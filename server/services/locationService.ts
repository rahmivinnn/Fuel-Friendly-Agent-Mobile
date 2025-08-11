import crypto from 'crypto';
import { storage } from '../storage';
import { notificationService } from './notificationService';

interface LocationData {
  userId: string;
  userType: 'agent' | 'customer';
  latitude: number;
  longitude: number;
  accuracy: number; // in meters
  timestamp: string;
  speed?: number; // km/h
  bearing?: number; // degrees
  altitude?: number; // meters
}

interface GeofenceArea {
  id: string;
  name: string;
  type: 'station' | 'delivery_zone' | 'restricted' | 'high_priority';
  centerLat: number;
  centerLng: number;
  radius: number; // meters
  isActive: boolean;
  createdAt: string;
}

interface LocationAlert {
  id: string;
  userId: string;
  alertType: 'geofence_enter' | 'geofence_exit' | 'speed_limit' | 'route_deviation' | 'emergency';
  message: string;
  location: {
    latitude: number;
    longitude: number;
  };
  timestamp: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  acknowledged: boolean;
}

interface RouteTracking {
  orderId: string;
  agentId: string;
  plannedRoute: {
    waypoints: { lat: number; lng: number; }[];
    estimatedDistance: number;
    estimatedDuration: number;
  };
  actualRoute: LocationData[];
  status: 'not_started' | 'in_progress' | 'completed' | 'deviated';
  startTime?: string;
  endTime?: string;
  deviations: {
    timestamp: string;
    deviation: number; // meters from planned route
    reason?: string;
  }[];
}

class LocationService {
  private userLocations: Map<string, LocationData> = new Map();
  private geofences: Map<string, GeofenceArea> = new Map();
  private locationAlerts: LocationAlert[] = [];
  private routeTracking: Map<string, RouteTracking> = new Map();
  private locationHistory: LocationData[] = [];

  constructor() {
    this.initializeGeofences();
    this.startLocationMonitoring();
  }

  // Initialize default geofences
  private async initializeGeofences() {
    // Mock stations data - in production this would come from database
    const stations = [
      { id: 'station_001', name: 'Downtown Station', latitude: 40.7128, longitude: -74.0060 },
      { id: 'station_002', name: 'Uptown Station', latitude: 40.7831, longitude: -73.9712 },
      { id: 'station_003', name: 'Airport Station', latitude: 40.6892, longitude: -74.1745 }
    ];
    
    for (const station of stations) {
      const geofence: GeofenceArea = {
        id: crypto.randomUUID(),
        name: `${station.name} Area`,
        type: 'station',
        centerLat: station.latitude,
        centerLng: station.longitude,
        radius: 100, // 100 meter radius
        isActive: true,
        createdAt: new Date().toISOString()
      };
      
      this.geofences.set(geofence.id, geofence);
    }

    // Add some delivery zones
    const deliveryZones = [
      { name: 'Downtown Zone', lat: 40.7128, lng: -74.0060, radius: 5000 },
      { name: 'Uptown Zone', lat: 40.7831, lng: -73.9712, radius: 3000 },
      { name: 'Business District', lat: 40.7549, lng: -73.9840, radius: 2000 }
    ];

    for (const zone of deliveryZones) {
      const geofence: GeofenceArea = {
        id: crypto.randomUUID(),
        name: zone.name,
        type: 'delivery_zone',
        centerLat: zone.lat,
        centerLng: zone.lng,
        radius: zone.radius,
        isActive: true,
        createdAt: new Date().toISOString()
      };
      
      this.geofences.set(geofence.id, geofence);
    }

    console.log(`Initialized ${this.geofences.size} geofences`);
  }

  // Update user location
  async updateLocation(locationData: LocationData): Promise<{
    success: boolean;
    alerts?: LocationAlert[];
    recommendations?: string[];
  }> {
    try {
      // Store current location
      this.userLocations.set(locationData.userId, locationData);
      
      // Add to history
      this.locationHistory.push(locationData);
      
      // Keep only last 1000 location records per user
      this.locationHistory = this.locationHistory.slice(-1000);

      // Check for geofence triggers
      const geofenceAlerts = await this.checkGeofences(locationData);
      
      // Check for route deviations if agent is on delivery
      const routeAlerts = await this.checkRouteDeviations(locationData);
      
      // Check speed limits
      const speedAlerts = await this.checkSpeedLimits(locationData);
      
      // Combine all alerts
      const allAlerts = [...geofenceAlerts, ...routeAlerts, ...speedAlerts];
      
      // Generate recommendations
      const recommendations = await this.generateLocationRecommendations(locationData);

      // Broadcast location update to relevant parties
      await this.broadcastLocationUpdate(locationData);

      console.log(`Location updated for ${locationData.userId}: ${locationData.latitude}, ${locationData.longitude}`);
      
      return {
        success: true,
        alerts: allAlerts,
        recommendations
      };
    } catch (error) {
      console.error('Location update error:', error);
      return { success: false };
    }
  }

  // Get current locations of all users or specific type
  async getCurrentLocations(userType?: 'agent' | 'customer', activeOnly: boolean = true): Promise<LocationData[]> {
    let locations = Array.from(this.userLocations.values());
    
    if (userType) {
      locations = locations.filter(loc => loc.userType === userType);
    }
    
    if (activeOnly) {
      // Only return locations updated within last 10 minutes
      const tenMinutesAgo = Date.now() - (10 * 60 * 1000);
      locations = locations.filter(loc => new Date(loc.timestamp).getTime() > tenMinutesAgo);
    }
    
    return locations;
  }

  // Get user's location history
  async getLocationHistory(userId: string, hours: number = 24): Promise<LocationData[]> {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    return this.locationHistory.filter(loc => 
      loc.userId === userId && 
      new Date(loc.timestamp) > since
    );
  }

  // Find nearby agents for a delivery location
  async findNearbyAgents(targetLat: number, targetLng: number, radiusKm: number = 10): Promise<{
    userId: string;
    distance: number;
    estimatedArrivalTime: number;
    location: LocationData;
  }[]> {
    const agentLocations = await this.getCurrentLocations('agent');
    const nearbyAgents: any[] = [];

    for (const agentLocation of agentLocations) {
      const distance = this.calculateDistance(
        targetLat, targetLng,
        agentLocation.latitude, agentLocation.longitude
      );
      
      if (distance <= radiusKm) {
        nearbyAgents.push({
          userId: agentLocation.userId,
          distance,
          estimatedArrivalTime: this.calculateEstimatedArrivalTime(distance, agentLocation.speed),
          location: agentLocation
        });
      }
    }

    // Sort by distance
    nearbyAgents.sort((a, b) => a.distance - b.distance);
    
    return nearbyAgents;
  }

  // Start route tracking for an order
  async startRouteTracking(orderId: string, agentId: string, plannedRoute: any): Promise<RouteTracking> {
    const routeTracking: RouteTracking = {
      orderId,
      agentId,
      plannedRoute,
      actualRoute: [],
      status: 'not_started',
      deviations: []
    };

    this.routeTracking.set(orderId, routeTracking);
    
    console.log(`Route tracking started for order ${orderId}`);
    return routeTracking;
  }

  // Update route tracking with agent's current location
  async updateRouteProgress(orderId: string, agentLocation: LocationData): Promise<void> {
    const tracking = this.routeTracking.get(orderId);
    if (!tracking) return;

    // Add current location to actual route
    tracking.actualRoute.push(agentLocation);
    
    // Update status
    if (tracking.status === 'not_started') {
      tracking.status = 'in_progress';
      tracking.startTime = agentLocation.timestamp;
    }

    // Check for route deviations
    const nearestWaypoint = this.findNearestWaypoint(tracking.plannedRoute.waypoints, agentLocation);
    const deviation = this.calculateDistance(
      agentLocation.latitude, agentLocation.longitude,
      nearestWaypoint.lat, nearestWaypoint.lng
    ) * 1000; // Convert to meters

    if (deviation > 500) { // More than 500m deviation
      tracking.deviations.push({
        timestamp: agentLocation.timestamp,
        deviation,
        reason: 'Route deviation detected'
      });
      
      if (tracking.status !== 'deviated') {
        tracking.status = 'deviated';
        
        // Send alert
        await this.createLocationAlert(agentLocation.userId, 'route_deviation', 
          `Agent has deviated ${Math.round(deviation)}m from planned route`, 
          agentLocation, 'medium');
      }
    }
  }

  // Complete route tracking
  async completeRouteTracking(orderId: string): Promise<RouteTracking | null> {
    const tracking = this.routeTracking.get(orderId);
    if (!tracking) return null;

    tracking.status = 'completed';
    tracking.endTime = new Date().toISOString();

    console.log(`Route tracking completed for order ${orderId}`);
    return tracking;
  }

  // Create geofence
  async createGeofence(geofenceData: Omit<GeofenceArea, 'id' | 'createdAt'>): Promise<GeofenceArea> {
    const geofence: GeofenceArea = {
      ...geofenceData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };

    this.geofences.set(geofence.id, geofence);
    
    console.log(`Geofence created: ${geofence.name}`);
    return geofence;
  }

  // Get location analytics
  async getLocationAnalytics(timeRange: 'day' | 'week' | 'month' = 'week'): Promise<any> {
    const now = Date.now();
    const timeRangeMs = {
      day: 24 * 60 * 60 * 1000,
      week: 7 * 24 * 60 * 60 * 1000,
      month: 30 * 24 * 60 * 60 * 1000
    };

    const since = new Date(now - timeRangeMs[timeRange]);
    const recentLocations = this.locationHistory.filter(loc => new Date(loc.timestamp) > since);

    const analytics = {
      totalLocationUpdates: recentLocations.length,
      activeUsers: new Set(recentLocations.map(loc => loc.userId)).size,
      
      agentMetrics: {
        totalAgents: recentLocations.filter(loc => loc.userType === 'agent').length,
        averageSpeed: this.calculateAverageSpeed(recentLocations.filter(loc => loc.userType === 'agent')),
        totalDistance: this.calculateTotalDistance(recentLocations.filter(loc => loc.userType === 'agent'))
      },
      
      geofenceActivity: {
        totalTriggers: this.locationAlerts.filter(alert => 
          alert.alertType.includes('geofence') && 
          new Date(alert.timestamp) > since
        ).length,
        mostActiveGeofence: await this.getMostActiveGeofence(since)
      },
      
      routeEfficiency: {
        completedRoutes: Array.from(this.routeTracking.values()).filter(r => r.status === 'completed').length,
        averageDeviation: this.calculateAverageRouteDeviation(),
        onTimeDeliveries: 0.92 // This would be calculated from actual data
      },
      
      alerts: {
        total: this.locationAlerts.filter(alert => new Date(alert.timestamp) > since).length,
        bySeverity: {
          low: this.locationAlerts.filter(alert => alert.severity === 'low' && new Date(alert.timestamp) > since).length,
          medium: this.locationAlerts.filter(alert => alert.severity === 'medium' && new Date(alert.timestamp) > since).length,
          high: this.locationAlerts.filter(alert => alert.severity === 'high' && new Date(alert.timestamp) > since).length,
          critical: this.locationAlerts.filter(alert => alert.severity === 'critical' && new Date(alert.timestamp) > since).length
        }
      }
    };

    return analytics;
  }

  // Emergency location request
  async requestEmergencyLocation(userId: string, reason: string): Promise<LocationData | null> {
    const location = this.userLocations.get(userId);
    if (!location) return null;

    // Create emergency alert
    await this.createLocationAlert(userId, 'emergency', 
      `Emergency location requested: ${reason}`, location, 'critical');

    // Notify emergency contacts
    await notificationService.sendNotification('emergency_team', {
      title: 'Emergency Location Request',
      body: `User ${userId} emergency: ${reason}`,
      data: { userId, location, reason, type: 'emergency' }
    });

    console.log(`Emergency location requested for ${userId}: ${reason}`);
    return location;
  }

  // Private helper methods
  private async checkGeofences(location: LocationData): Promise<LocationAlert[]> {
    const alerts: LocationAlert[] = [];
    const previousLocation = this.locationHistory.find(loc => 
      loc.userId === location.userId && 
      loc.timestamp !== location.timestamp
    );

    for (const geofence of this.geofences.values()) {
      if (!geofence.isActive) continue;

      const currentlyInside = this.isInsideGeofence(location, geofence);
      const previouslyInside = previousLocation ? this.isInsideGeofence(previousLocation, geofence) : false;

      // Entering geofence
      if (currentlyInside && !previouslyInside) {
        const alert = await this.createLocationAlert(
          location.userId, 
          'geofence_enter', 
          `Entered ${geofence.name}`, 
          location, 
          'low'
        );
        alerts.push(alert);
      }
      // Exiting geofence
      else if (!currentlyInside && previouslyInside) {
        const alert = await this.createLocationAlert(
          location.userId, 
          'geofence_exit', 
          `Exited ${geofence.name}`, 
          location, 
          'low'
        );
        alerts.push(alert);
      }
    }

    return alerts;
  }

  private async checkRouteDeviations(location: LocationData): Promise<LocationAlert[]> {
    const alerts: LocationAlert[] = [];
    
    // Find active route tracking for this user
    const activeTracking = Array.from(this.routeTracking.values()).find(
      tracking => tracking.agentId === location.userId && tracking.status === 'in_progress'
    );

    if (activeTracking) {
      await this.updateRouteProgress(activeTracking.orderId, location);
    }

    return alerts;
  }

  private async checkSpeedLimits(location: LocationData): Promise<LocationAlert[]> {
    const alerts: LocationAlert[] = [];
    
    if (location.speed && location.speed > 80) { // Speed limit: 80 km/h
      const alert = await this.createLocationAlert(
        location.userId,
        'speed_limit',
        `Speed limit exceeded: ${location.speed} km/h`,
        location,
        'medium'
      );
      alerts.push(alert);
    }

    return alerts;
  }

  private async generateLocationRecommendations(location: LocationData): Promise<string[]> {
    const recommendations: string[] = [];
    
    // Find nearby fuel stations
    const nearbyStations = await this.findNearbyFuelStations(location.latitude, location.longitude, 5);
    if (nearbyStations.length > 0) {
      recommendations.push(`${nearbyStations.length} fuel stations within 5km`);
    }

    // Check traffic conditions (mock)
    if (Math.random() > 0.7) {
      recommendations.push('Heavy traffic detected. Consider alternative route');
    }

    // Weather alerts (mock)
    if (Math.random() > 0.8) {
      recommendations.push('Weather alert: Rain expected. Drive carefully');
    }

    return recommendations;
  }

  private async broadcastLocationUpdate(location: LocationData): Promise<void> {
    // Broadcast to relevant parties (customers tracking their delivery, dispatchers, etc.)
    if (location.userType === 'agent') {
      // Find active orders for this agent
      const activeOrders = await storage.getActiveOrdersForAgent(location.userId);
      
      for (const order of activeOrders) {
        // Notify customer of agent's location
        await notificationService.sendNotification(order.customerId, {
          title: 'Delivery Update',
          body: 'Your delivery agent is on the way',
          data: { orderId: order.id, agentLocation: location, type: 'location_update' }
        });
      }
    }
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private calculateEstimatedArrivalTime(distanceKm: number, currentSpeedKmh?: number): number {
    const averageSpeed = currentSpeedKmh || 40; // Default to 40 km/h
    return Math.round((distanceKm / averageSpeed) * 60); // Return in minutes
  }

  private isInsideGeofence(location: LocationData, geofence: GeofenceArea): boolean {
    const distance = this.calculateDistance(
      location.latitude, location.longitude,
      geofence.centerLat, geofence.centerLng
    ) * 1000; // Convert to meters
    
    return distance <= geofence.radius;
  }

  private findNearestWaypoint(waypoints: { lat: number; lng: number; }[], location: LocationData): { lat: number; lng: number; } {
    let nearestWaypoint = waypoints[0];
    let minDistance = this.calculateDistance(location.latitude, location.longitude, waypoints[0].lat, waypoints[0].lng);

    for (let i = 1; i < waypoints.length; i++) {
      const distance = this.calculateDistance(location.latitude, location.longitude, waypoints[i].lat, waypoints[i].lng);
      if (distance < minDistance) {
        minDistance = distance;
        nearestWaypoint = waypoints[i];
      }
    }

    return nearestWaypoint;
  }

  private async createLocationAlert(userId: string, alertType: LocationAlert['alertType'], message: string, location: LocationData, severity: LocationAlert['severity']): Promise<LocationAlert> {
    const alert: LocationAlert = {
      id: crypto.randomUUID(),
      userId,
      alertType,
      message,
      location: {
        latitude: location.latitude,
        longitude: location.longitude
      },
      timestamp: new Date().toISOString(),
      severity,
      acknowledged: false
    };

    this.locationAlerts.push(alert);

    // Send notification for high/critical alerts
    if (severity === 'high' || severity === 'critical') {
      await notificationService.sendNotification(userId, {
        title: 'Location Alert',
        body: message,
        data: { alertId: alert.id, type: 'location_alert' }
      });
    }

    return alert;
  }

  private async findNearbyFuelStations(lat: number, lng: number, radiusKm: number): Promise<any[]> {
    // Mock stations data - in production this would come from database
    const stations = [
      { id: 'station_001', name: 'Downtown Station', latitude: 40.7128, longitude: -74.0060 },
      { id: 'station_002', name: 'Uptown Station', latitude: 40.7831, longitude: -73.9712 },
      { id: 'station_003', name: 'Airport Station', latitude: 40.6892, longitude: -74.1745 }
    ];
    const nearbyStations: any[] = [];

    for (const station of stations) {
      const distance = this.calculateDistance(lat, lng, station.latitude, station.longitude);
      if (distance <= radiusKm) {
        nearbyStations.push({ ...station, distance });
      }
    }

    return nearbyStations.sort((a, b) => a.distance - b.distance);
  }

  private calculateAverageSpeed(locations: LocationData[]): number {
    const locationsWithSpeed = locations.filter(loc => loc.speed !== undefined);
    if (locationsWithSpeed.length === 0) return 0;
    
    const totalSpeed = locationsWithSpeed.reduce((sum, loc) => sum + (loc.speed || 0), 0);
    return totalSpeed / locationsWithSpeed.length;
  }

  private calculateTotalDistance(locations: LocationData[]): number {
    if (locations.length < 2) return 0;
    
    let totalDistance = 0;
    for (let i = 1; i < locations.length; i++) {
      totalDistance += this.calculateDistance(
        locations[i-1].latitude, locations[i-1].longitude,
        locations[i].latitude, locations[i].longitude
      );
    }
    
    return totalDistance;
  }

  private async getMostActiveGeofence(since: Date): Promise<string> {
    const geofenceActivity = new Map<string, number>();
    
    const recentAlerts = this.locationAlerts.filter(alert => 
      alert.alertType.includes('geofence') && 
      new Date(alert.timestamp) > since
    );
    
    // This would need to track which geofence triggered each alert
    return 'Downtown Zone'; // Placeholder
  }

  private calculateAverageRouteDeviation(): number {
    const completedRoutes = Array.from(this.routeTracking.values()).filter(r => r.status === 'completed');
    if (completedRoutes.length === 0) return 0;
    
    let totalDeviation = 0;
    let deviationCount = 0;
    
    for (const route of completedRoutes) {
      for (const deviation of route.deviations) {
        totalDeviation += deviation.deviation;
        deviationCount++;
      }
    }
    
    return deviationCount > 0 ? totalDeviation / deviationCount : 0;
  }

  // Start background location monitoring
  private startLocationMonitoring(): void {
    // Clean up old location data every hour
    setInterval(() => {
      const oneHourAgo = Date.now() - (60 * 60 * 1000);
      this.locationHistory = this.locationHistory.filter(loc => 
        new Date(loc.timestamp).getTime() > oneHourAgo
      );
      
      // Clean up old alerts
      const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
      this.locationAlerts = this.locationAlerts.filter(alert => 
        new Date(alert.timestamp).getTime() > oneDayAgo
      );
    }, 60 * 60 * 1000); // Every hour

    console.log('Location monitoring started');
  }
}

export const locationService = new LocationService();