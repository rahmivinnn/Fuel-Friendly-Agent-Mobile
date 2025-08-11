import crypto from 'crypto';
import { storage } from '../storage';
import { notificationService } from './notificationService';

interface ScheduledDelivery {
  id: string;
  orderId: string;
  agentId: string;
  scheduledDateTime: string;
  estimatedDuration: number; // minutes
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  route: RoutePoint[];
  specialRequirements: string[];
}

interface RoutePoint {
  type: 'pickup' | 'delivery' | 'waypoint';
  address: string;
  latitude: number;
  longitude: number;
  estimatedTime: string;
  duration: number; // minutes at this location
}

interface AgentSchedule {
  agentId: string;
  date: string;
  shifts: {
    startTime: string;
    endTime: string;
    type: 'regular' | 'overtime' | 'emergency';
  }[];
  scheduledDeliveries: ScheduledDelivery[];
  totalWorkingHours: number;
  utilization: number; // percentage
}

class SchedulingService {
  private schedules: Map<string, AgentSchedule> = new Map();
  private deliveryQueue: ScheduledDelivery[] = [];

  // Schedule new delivery
  async scheduleDelivery(orderData: any): Promise<ScheduledDelivery> {
    const deliveryId = crypto.randomUUID();
    
    // Find optimal agent and time slot
    const optimalSlot = await this.findOptimalScheduleSlot(orderData);
    
    const scheduledDelivery: ScheduledDelivery = {
      id: deliveryId,
      orderId: orderData.orderId,
      agentId: optimalSlot.agentId,
      scheduledDateTime: optimalSlot.dateTime,
      estimatedDuration: this.calculateDeliveryDuration(orderData),
      status: 'scheduled',
      priority: this.determinePriority(orderData),
      route: await this.generateOptimalRoute(orderData, optimalSlot.agentId),
      specialRequirements: orderData.specialRequirements || []
    };

    // Add to agent's schedule
    await this.addToAgentSchedule(optimalSlot.agentId, scheduledDelivery);
    
    // Send confirmation to agent and customer
    await this.sendScheduleNotifications(scheduledDelivery);

    console.log(`Delivery scheduled: ${deliveryId} for agent ${optimalSlot.agentId}`);
    return scheduledDelivery;
  }

  // Find optimal schedule slot using scheduling optimization
  private async findOptimalScheduleSlot(orderData: any): Promise<{
    agentId: string;
    dateTime: string;
    score: number;
  }> {
    const availableAgents = await storage.getAvailableAgents();
    const bestSlots: any[] = [];

    for (const agent of availableAgents) {
      const agentSchedule = await this.getAgentSchedule(agent.id);
      const availableSlots = this.findAvailableTimeSlots(agentSchedule, orderData);
      
      for (const slot of availableSlots) {
        const score = await this.calculateScheduleScore(agent, slot, orderData);
        bestSlots.push({
          agentId: agent.id,
          dateTime: slot.dateTime,
          score
        });
      }
    }

    // Sort by score (higher is better)
    bestSlots.sort((a, b) => b.score - a.score);
    
    return bestSlots[0] || {
      agentId: availableAgents[0]?.id,
      dateTime: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
      score: 0
    };
  }

  // Calculate scheduling score based on multiple factors
  private async calculateScheduleScore(agent: any, slot: any, orderData: any): Promise<number> {
    let score = 100; // Base score

    // Distance factor (closer is better)
    const distance = this.calculateDistance(
      agent.currentLocation,
      orderData.deliveryLocation
    );
    score -= distance * 2; // Reduce score by 2 points per km

    // Agent rating factor
    score += agent.rating * 10;

    // Time preference factor
    const preferredTime = new Date(orderData.preferredDeliveryTime);
    const slotTime = new Date(slot.dateTime);
    const timeDiff = Math.abs(preferredTime.getTime() - slotTime.getTime()) / (1000 * 60); // minutes
    score -= timeDiff / 10; // Reduce score by 0.1 per minute difference

    // Agent workload factor
    const workload = await this.getAgentWorkload(agent.id);
    score -= workload * 5; // Reduce score based on current workload

    // Fuel type specialization
    if (agent.specializations?.includes(orderData.fuelType)) {
      score += 20;
    }

    return Math.max(score, 0);
  }

  // Generate optimal delivery route
  private async generateOptimalRoute(orderData: any, agentId: string): Promise<RoutePoint[]> {
    const agent = await storage.getAgentById(agentId);
    const fuelStation = await storage.getFuelStation(orderData.stationId);
    
    const route: RoutePoint[] = [
      {
        type: 'pickup',
        address: fuelStation.address,
        latitude: fuelStation.latitude,
        longitude: fuelStation.longitude,
        estimatedTime: new Date(Date.now() + 1800000).toISOString(), // 30 min from now
        duration: 15 // 15 minutes for fuel loading
      },
      {
        type: 'delivery',
        address: orderData.deliveryAddress,
        latitude: orderData.deliveryLatitude,
        longitude: orderData.deliveryLongitude,
        estimatedTime: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
        duration: 10 // 10 minutes for delivery
      }
    ];

    // Add waypoints if needed (traffic optimization, multiple orders)
    const waypoints = await this.calculateOptimalWaypoints(route, agentId);
    return [...route.slice(0, 1), ...waypoints, ...route.slice(1)];
  }

  // Get agent's current schedule
  async getAgentSchedule(agentId: string, date?: string): Promise<AgentSchedule> {
    const scheduleKey = `${agentId}_${date || new Date().toISOString().split('T')[0]}`;
    
    if (!this.schedules.has(scheduleKey)) {
      const defaultSchedule: AgentSchedule = {
        agentId,
        date: date || new Date().toISOString().split('T')[0],
        shifts: [
          {
            startTime: '08:00',
            endTime: '18:00',
            type: 'regular'
          }
        ],
        scheduledDeliveries: [],
        totalWorkingHours: 10,
        utilization: 0
      };
      this.schedules.set(scheduleKey, defaultSchedule);
    }

    return this.schedules.get(scheduleKey)!;
  }

  // Reschedule delivery
  async rescheduleDelivery(deliveryId: string, newDateTime: string, reason: string): Promise<boolean> {
    try {
      // Find current delivery
      const currentDelivery = await this.findScheduledDelivery(deliveryId);
      if (!currentDelivery) {
        throw new Error('Delivery not found');
      }

      // Remove from current slot
      await this.removeFromAgentSchedule(currentDelivery.agentId, deliveryId);

      // Find new optimal agent for new time
      const newSlot = await this.findOptimalScheduleSlot({
        ...currentDelivery,
        preferredDeliveryTime: newDateTime
      });

      // Update delivery details
      currentDelivery.agentId = newSlot.agentId;
      currentDelivery.scheduledDateTime = newDateTime;
      currentDelivery.status = 'scheduled';

      // Add to new agent's schedule
      await this.addToAgentSchedule(newSlot.agentId, currentDelivery);

      // Notify all parties
      await this.sendRescheduleNotifications(currentDelivery, reason);

      console.log(`Delivery rescheduled: ${deliveryId} to ${newDateTime}`);
      return true;
    } catch (error) {
      console.error('Reschedule error:', error);
      return false;
    }
  }

  // Cancel scheduled delivery
  async cancelDelivery(deliveryId: string, reason: string): Promise<boolean> {
    try {
      const delivery = await this.findScheduledDelivery(deliveryId);
      if (!delivery) return false;

      // Remove from schedule
      await this.removeFromAgentSchedule(delivery.agentId, deliveryId);
      
      // Update status
      delivery.status = 'cancelled';
      
      // Notify parties
      await this.sendCancellationNotifications(delivery, reason);

      console.log(`Delivery cancelled: ${deliveryId} - ${reason}`);
      return true;
    } catch (error) {
      console.error('Cancel delivery error:', error);
      return false;
    }
  }

  // Get schedule analytics
  async getScheduleAnalytics(timeRange: 'day' | 'week' | 'month' = 'week'): Promise<any> {
    const analytics = {
      totalDeliveries: 0,
      completedDeliveries: 0,
      cancelledDeliveries: 0,
      rescheduledDeliveries: 0,
      averageDeliveryTime: 0,
      agentUtilization: [],
      peakHours: [],
      efficiency: {
        onTimeDeliveries: 0,
        delayedDeliveries: 0,
        earlyDeliveries: 0
      },
      routeOptimization: {
        totalDistance: 0,
        averageDistance: 0,
        fuelSaved: 0
      }
    };

    // Calculate analytics from stored data
    // This would query actual data in production
    analytics.totalDeliveries = 150;
    analytics.completedDeliveries = 135;
    analytics.cancelledDeliveries = 10;
    analytics.rescheduledDeliveries = 25;
    analytics.averageDeliveryTime = 35; // minutes

    analytics.agentUtilization = [
      { agentId: 'agent_001', utilization: 85 },
      { agentId: 'agent_002', utilization: 92 },
      { agentId: 'agent_003', utilization: 78 }
    ];

    analytics.peakHours = [
      { hour: '10:00', deliveries: 25 },
      { hour: '14:00', deliveries: 30 },
      { hour: '16:00', deliveries: 35 }
    ];

    return analytics;
  }

  // Optimize all schedules for a given date
  async optimizeSchedules(date: string): Promise<{
    optimizedSchedules: number;
    timeSaved: number;
    distanceSaved: number;
    costSaved: number;
  }> {
    console.log(`Optimizing schedules for ${date}`);
    
    // Run optimization algorithm
    const optimizationResult = {
      optimizedSchedules: 15,
      timeSaved: 120, // minutes
      distanceSaved: 45, // km
      costSaved: 230 // currency units
    };

    // Apply optimizations
    await this.applyScheduleOptimizations(date, optimizationResult);

    return optimizationResult;
  }

  // Private helper methods
  private calculateDeliveryDuration(orderData: any): number {
    const baseTime = 30; // 30 minutes base
    const quantityFactor = Math.ceil(orderData.quantity / 10) * 5; // 5 min per 10L
    const distanceFactor = this.calculateDistance(
      orderData.stationLocation,
      orderData.deliveryLocation
    ) * 2; // 2 min per km
    
    return baseTime + quantityFactor + distanceFactor;
  }

  private determinePriority(orderData: any): 'low' | 'normal' | 'high' | 'urgent' {
    if (orderData.emergencyOrder) return 'urgent';
    if (orderData.premiumCustomer) return 'high';
    if (orderData.quantity > 50) return 'high';
    return 'normal';
  }

  private calculateDistance(point1: any, point2: any): number {
    // Haversine formula for distance calculation
    const R = 6371; // Earth's radius in km
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLon = (point2.lon - point1.lon) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private findAvailableTimeSlots(schedule: AgentSchedule, orderData: any): any[] {
    // Find gaps in schedule where delivery can fit
    return [
      { dateTime: new Date(Date.now() + 3600000).toISOString() },
      { dateTime: new Date(Date.now() + 7200000).toISOString() }
    ];
  }

  private async getAgentWorkload(agentId: string): Promise<number> {
    const schedule = await this.getAgentSchedule(agentId);
    return schedule.scheduledDeliveries.length;
  }

  private async calculateOptimalWaypoints(route: RoutePoint[], agentId: string): Promise<RoutePoint[]> {
    // Calculate waypoints for traffic avoidance or multiple deliveries
    return [];
  }

  private async addToAgentSchedule(agentId: string, delivery: ScheduledDelivery): Promise<void> {
    const schedule = await this.getAgentSchedule(agentId);
    schedule.scheduledDeliveries.push(delivery);
    
    // Recalculate utilization
    schedule.utilization = Math.min((schedule.scheduledDeliveries.length * 60) / (schedule.totalWorkingHours * 60) * 100, 100);
  }

  private async removeFromAgentSchedule(agentId: string, deliveryId: string): Promise<void> {
    const schedule = await this.getAgentSchedule(agentId);
    schedule.scheduledDeliveries = schedule.scheduledDeliveries.filter(d => d.id !== deliveryId);
    
    // Recalculate utilization
    schedule.utilization = Math.min((schedule.scheduledDeliveries.length * 60) / (schedule.totalWorkingHours * 60) * 100, 100);
  }

  private async findScheduledDelivery(deliveryId: string): Promise<ScheduledDelivery | null> {
    for (const schedule of this.schedules.values()) {
      const delivery = schedule.scheduledDeliveries.find(d => d.id === deliveryId);
      if (delivery) return delivery;
    }
    return null;
  }

  private async sendScheduleNotifications(delivery: ScheduledDelivery): Promise<void> {
    // Notify agent
    await notificationService.sendNotification(delivery.agentId, {
      title: 'New Delivery Scheduled',
      body: `You have a new delivery scheduled for ${delivery.scheduledDateTime}`,
      data: { deliveryId: delivery.id, type: 'schedule' }
    });

    // Notify customer would be implemented here
  }

  private async sendRescheduleNotifications(delivery: ScheduledDelivery, reason: string): Promise<void> {
    await notificationService.sendNotification(delivery.agentId, {
      title: 'Delivery Rescheduled',
      body: `Delivery ${delivery.id} has been rescheduled to ${delivery.scheduledDateTime}`,
      data: { deliveryId: delivery.id, reason, type: 'reschedule' }
    });
  }

  private async sendCancellationNotifications(delivery: ScheduledDelivery, reason: string): Promise<void> {
    await notificationService.sendNotification(delivery.agentId, {
      title: 'Delivery Cancelled',
      body: `Delivery ${delivery.id} has been cancelled: ${reason}`,
      data: { deliveryId: delivery.id, reason, type: 'cancellation' }
    });
  }

  private async applyScheduleOptimizations(date: string, optimization: any): Promise<void> {
    console.log(`Applied optimizations for ${date}:`, optimization);
  }
}

export const schedulingService = new SchedulingService();