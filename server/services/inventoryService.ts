import crypto from 'crypto';
import { storage } from '../storage';
import { notificationService } from './notificationService';

interface InventoryItem {
  id: string;
  stationId: string;
  fuelType: 'gasoline' | 'diesel' | 'premium' | 'electric';
  currentLevel: number; // in liters
  maxCapacity: number;
  minThreshold: number;
  reorderLevel: number;
  unitCost: number;
  currency: string;
  lastUpdated: string;
  status: 'available' | 'low' | 'critical' | 'out_of_stock' | 'maintenance';
}

interface SupplyOrder {
  id: string;
  stationId: string;
  supplierId: string;
  items: {
    fuelType: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
  totalAmount: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'in_transit' | 'delivered' | 'cancelled';
  orderDate: string;
  expectedDeliveryDate: string;
  actualDeliveryDate?: string;
}

interface InventoryTransaction {
  id: string;
  stationId: string;
  fuelType: string;
  type: 'inbound' | 'outbound' | 'transfer' | 'adjustment';
  quantity: number;
  previousLevel: number;
  newLevel: number;
  orderId?: string;
  supplyOrderId?: string;
  agentId?: string;
  timestamp: string;
  reason?: string;
}

interface StationInventoryReport {
  stationId: string;
  stationName: string;
  totalValue: number;
  items: InventoryItem[];
  alerts: {
    lowStock: InventoryItem[];
    criticalStock: InventoryItem[];
    outOfStock: InventoryItem[];
  };
  projectedRunOut: {
    fuelType: string;
    estimatedDays: number;
  }[];
}

class InventoryService {
  private inventory: Map<string, InventoryItem> = new Map();
  private supplyOrders: Map<string, SupplyOrder> = new Map();
  private transactions: InventoryTransaction[] = [];

  constructor() {
    this.initializeInventory();
    this.startInventoryMonitoring();
  }

  // Initialize sample inventory data
  private async initializeInventory() {
    // Mock stations data - in production this would come from database
    const stations = [
      { id: 'station_001', name: 'Downtown Station', latitude: 40.7128, longitude: -74.0060 },
      { id: 'station_002', name: 'Uptown Station', latitude: 40.7831, longitude: -73.9712 },
      { id: 'station_003', name: 'Airport Station', latitude: 40.6892, longitude: -74.1745 }
    ];
    
    for (const station of stations) {
      const fuelTypes = ['gasoline', 'diesel', 'premium'];
      
      for (const fuelType of fuelTypes) {
        const inventoryItem: InventoryItem = {
          id: crypto.randomUUID(),
          stationId: station.id,
          fuelType: fuelType as any,
          currentLevel: Math.floor(Math.random() * 8000) + 2000, // 2000-10000L
          maxCapacity: 10000,
          minThreshold: 1000,
          reorderLevel: 2000,
          unitCost: this.getFuelUnitCost(fuelType),
          currency: 'USD',
          lastUpdated: new Date().toISOString(),
          status: 'available'
        };

        // Update status based on current level
        inventoryItem.status = this.calculateInventoryStatus(inventoryItem);
        
        this.inventory.set(inventoryItem.id, inventoryItem);
        
        console.log(`Initialized inventory: ${station.name} - ${fuelType}: ${inventoryItem.currentLevel}L`);
      }
    }
  }

  // Process fuel delivery from station to customer
  async processFuelDelivery(orderId: string, agentId: string, stationId: string, fuelType: string, quantity: number): Promise<{
    success: boolean;
    message: string;
    availableQuantity?: number;
  }> {
    try {
      // Find inventory item
      const inventoryItem = this.findInventoryItem(stationId, fuelType);
      if (!inventoryItem) {
        return { success: false, message: 'Fuel type not available at this station' };
      }

      // Check availability
      if (inventoryItem.currentLevel < quantity) {
        return {
          success: false,
          message: 'Insufficient fuel quantity available',
          availableQuantity: inventoryItem.currentLevel
        };
      }

      // Process transaction
      const transaction: InventoryTransaction = {
        id: crypto.randomUUID(),
        stationId,
        fuelType,
        type: 'outbound',
        quantity: -quantity, // negative for outbound
        previousLevel: inventoryItem.currentLevel,
        newLevel: inventoryItem.currentLevel - quantity,
        orderId,
        agentId,
        timestamp: new Date().toISOString(),
        reason: `Fuel delivery for order ${orderId}`
      };

      // Update inventory
      inventoryItem.currentLevel -= quantity;
      inventoryItem.lastUpdated = new Date().toISOString();
      inventoryItem.status = this.calculateInventoryStatus(inventoryItem);

      // Record transaction
      this.transactions.push(transaction);

      // Check for reorder needed
      if (inventoryItem.currentLevel <= inventoryItem.reorderLevel) {
        await this.triggerAutoReorder(inventoryItem);
      }

      // Send alerts if necessary
      await this.checkAndSendInventoryAlerts(inventoryItem);

      console.log(`Fuel delivered: ${quantity}L of ${fuelType} from ${stationId} for order ${orderId}`);
      return { success: true, message: 'Fuel delivery processed successfully' };
    } catch (error) {
      console.error('Fuel delivery processing error:', error);
      return { success: false, message: 'Failed to process fuel delivery' };
    }
  }

  // Process supply delivery to station
  async processSupplyDelivery(supplyOrderId: string): Promise<boolean> {
    try {
      const supplyOrder = this.supplyOrders.get(supplyOrderId);
      if (!supplyOrder) {
        throw new Error('Supply order not found');
      }

      for (const item of supplyOrder.items) {
        const inventoryItem = this.findInventoryItem(supplyOrder.stationId, item.fuelType);
        if (inventoryItem) {
          const transaction: InventoryTransaction = {
            id: crypto.randomUUID(),
            stationId: supplyOrder.stationId,
            fuelType: item.fuelType,
            type: 'inbound',
            quantity: item.quantity,
            previousLevel: inventoryItem.currentLevel,
            newLevel: Math.min(inventoryItem.currentLevel + item.quantity, inventoryItem.maxCapacity),
            supplyOrderId,
            timestamp: new Date().toISOString(),
            reason: `Supply delivery from order ${supplyOrderId}`
          };

          // Update inventory (don't exceed capacity)
          const actualQuantity = Math.min(item.quantity, inventoryItem.maxCapacity - inventoryItem.currentLevel);
          inventoryItem.currentLevel += actualQuantity;
          inventoryItem.lastUpdated = new Date().toISOString();
          inventoryItem.status = this.calculateInventoryStatus(inventoryItem);

          this.transactions.push(transaction);
        }
      }

      // Update supply order status
      supplyOrder.status = 'delivered';
      supplyOrder.actualDeliveryDate = new Date().toISOString();

      console.log(`Supply order delivered: ${supplyOrderId}`);
      return true;
    } catch (error) {
      console.error('Supply delivery processing error:', error);
      return false;
    }
  }

  // Create supply order (auto-reorder)
  async createSupplyOrder(stationId: string, items: any[]): Promise<SupplyOrder> {
    const supplyOrder: SupplyOrder = {
      id: crypto.randomUUID(),
      stationId,
      supplierId: 'supplier_default', // Default supplier
      items: items.map(item => ({
        fuelType: item.fuelType,
        quantity: item.quantity,
        unitPrice: this.getFuelUnitCost(item.fuelType),
        totalPrice: item.quantity * this.getFuelUnitCost(item.fuelType)
      })),
      totalAmount: items.reduce((total, item) => total + (item.quantity * this.getFuelUnitCost(item.fuelType)), 0),
      currency: 'USD',
      status: 'pending',
      orderDate: new Date().toISOString(),
      expectedDeliveryDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // Tomorrow
    };

    this.supplyOrders.set(supplyOrder.id, supplyOrder);

    // Notify station manager
    await notificationService.sendNotification('station_' + stationId, {
      title: 'Supply Order Created',
      body: `New supply order ${supplyOrder.id} created for ${supplyOrder.totalAmount} ${supplyOrder.currency}`,
      data: { supplyOrderId: supplyOrder.id, type: 'supply_order' }
    });

    console.log(`Supply order created: ${supplyOrder.id} for station ${stationId}`);
    return supplyOrder;
  }

  // Get inventory report for station
  async getStationInventoryReport(stationId: string): Promise<StationInventoryReport> {
    const station = await storage.getFuelStation(stationId);
    const stationItems = Array.from(this.inventory.values()).filter(item => item.stationId === stationId);

    const report: StationInventoryReport = {
      stationId,
      stationName: station?.name || 'Unknown Station',
      totalValue: stationItems.reduce((total, item) => total + (item.currentLevel * item.unitCost), 0),
      items: stationItems,
      alerts: {
        lowStock: stationItems.filter(item => item.status === 'low'),
        criticalStock: stationItems.filter(item => item.status === 'critical'),
        outOfStock: stationItems.filter(item => item.status === 'out_of_stock')
      },
      projectedRunOut: await this.calculateProjectedRunOut(stationId)
    };

    return report;
  }

  // Get system-wide inventory analytics
  async getInventoryAnalytics(timeRange: 'day' | 'week' | 'month' = 'week'): Promise<any> {
    const analytics = {
      totalValue: 0,
      totalVolume: 0,
      stationCount: new Set(Array.from(this.inventory.values()).map(item => item.stationId)).size,
      
      stockLevels: {
        healthy: 0,
        low: 0,
        critical: 0,
        outOfStock: 0
      },
      
      consumption: {
        gasoline: 0,
        diesel: 0,
        premium: 0
      },
      
      reorderActivity: {
        ordersThisWeek: 0,
        totalValue: 0,
        pendingOrders: Array.from(this.supplyOrders.values()).filter(order => order.status === 'pending').length
      },
      
      topConsumingStations: await this.getTopConsumingStations(5),
      fuelTypeDistribution: await this.getFuelTypeDistribution(),
      
      trends: {
        consumptionTrend: 'increasing', // This would be calculated from historical data
        costTrend: 'stable',
        efficiencyScore: 85
      }
    };

    // Calculate totals
    for (const item of this.inventory.values()) {
      analytics.totalValue += item.currentLevel * item.unitCost;
      analytics.totalVolume += item.currentLevel;
      
      switch (item.status) {
        case 'available':
          analytics.stockLevels.healthy++;
          break;
        case 'low':
          analytics.stockLevels.low++;
          break;
        case 'critical':
          analytics.stockLevels.critical++;
          break;
        case 'out_of_stock':
          analytics.stockLevels.outOfStock++;
          break;
      }
    }

    // Calculate consumption from recent transactions
    const recentTransactions = this.transactions.filter(t => 
      new Date(t.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) && t.type === 'outbound'
    );

    for (const transaction of recentTransactions) {
      if (transaction.fuelType === 'gasoline') analytics.consumption.gasoline += Math.abs(transaction.quantity);
      if (transaction.fuelType === 'diesel') analytics.consumption.diesel += Math.abs(transaction.quantity);
      if (transaction.fuelType === 'premium') analytics.consumption.premium += Math.abs(transaction.quantity);
    }

    return analytics;
  }

  // Manual inventory adjustment
  async adjustInventory(stationId: string, fuelType: string, adjustmentQuantity: number, reason: string, userId: string): Promise<boolean> {
    try {
      const inventoryItem = this.findInventoryItem(stationId, fuelType);
      if (!inventoryItem) return false;

      const transaction: InventoryTransaction = {
        id: crypto.randomUUID(),
        stationId,
        fuelType,
        type: 'adjustment',
        quantity: adjustmentQuantity,
        previousLevel: inventoryItem.currentLevel,
        newLevel: Math.max(0, inventoryItem.currentLevel + adjustmentQuantity),
        timestamp: new Date().toISOString(),
        reason: `Manual adjustment: ${reason} (by ${userId})`
      };

      // Update inventory
      inventoryItem.currentLevel = Math.max(0, inventoryItem.currentLevel + adjustmentQuantity);
      inventoryItem.lastUpdated = new Date().toISOString();
      inventoryItem.status = this.calculateInventoryStatus(inventoryItem);

      this.transactions.push(transaction);

      console.log(`Inventory adjusted: ${adjustmentQuantity}L of ${fuelType} at ${stationId} - ${reason}`);
      return true;
    } catch (error) {
      console.error('Inventory adjustment error:', error);
      return false;
    }
  }

  // Get inventory transactions
  async getInventoryTransactions(filters: {
    stationId?: string;
    fuelType?: string;
    type?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  } = {}): Promise<InventoryTransaction[]> {
    let transactions = [...this.transactions];

    // Apply filters
    if (filters.stationId) {
      transactions = transactions.filter(t => t.stationId === filters.stationId);
    }
    if (filters.fuelType) {
      transactions = transactions.filter(t => t.fuelType === filters.fuelType);
    }
    if (filters.type) {
      transactions = transactions.filter(t => t.type === filters.type);
    }
    if (filters.startDate) {
      transactions = transactions.filter(t => new Date(t.timestamp) >= new Date(filters.startDate!));
    }
    if (filters.endDate) {
      transactions = transactions.filter(t => new Date(t.timestamp) <= new Date(filters.endDate!));
    }

    // Sort by timestamp (newest first)
    transactions.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Limit results
    if (filters.limit) {
      transactions = transactions.slice(0, filters.limit);
    }

    return transactions;
  }

  // Private helper methods
  private findInventoryItem(stationId: string, fuelType: string): InventoryItem | null {
    return Array.from(this.inventory.values()).find(
      item => item.stationId === stationId && item.fuelType === fuelType
    ) || null;
  }

  private calculateInventoryStatus(item: InventoryItem): InventoryItem['status'] {
    if (item.currentLevel === 0) return 'out_of_stock';
    if (item.currentLevel <= item.minThreshold) return 'critical';
    if (item.currentLevel <= item.reorderLevel) return 'low';
    return 'available';
  }

  private getFuelUnitCost(fuelType: string): number {
    const costs = {
      gasoline: 1.2,
      diesel: 1.1,
      premium: 1.5,
      electric: 0.8
    };
    return costs[fuelType] || 1.0;
  }

  private async triggerAutoReorder(item: InventoryItem): Promise<void> {
    const reorderQuantity = item.maxCapacity - item.currentLevel;
    
    await this.createSupplyOrder(item.stationId, [{
      fuelType: item.fuelType,
      quantity: reorderQuantity
    }]);

    console.log(`Auto-reorder triggered for ${item.fuelType} at ${item.stationId}: ${reorderQuantity}L`);
  }

  private async checkAndSendInventoryAlerts(item: InventoryItem): Promise<void> {
    if (item.status === 'critical' || item.status === 'out_of_stock') {
      await notificationService.sendNotification('station_' + item.stationId, {
        title: `${item.status === 'out_of_stock' ? 'Out of Stock' : 'Critical Stock Level'}`,
        body: `${item.fuelType} at station is ${item.status === 'out_of_stock' ? 'out of stock' : 'critically low'}: ${item.currentLevel}L remaining`,
        data: { stationId: item.stationId, fuelType: item.fuelType, level: item.currentLevel, type: 'inventory_alert' }
      });
    }
  }

  private async calculateProjectedRunOut(stationId: string): Promise<{ fuelType: string; estimatedDays: number; }[]> {
    const stationItems = Array.from(this.inventory.values()).filter(item => item.stationId === stationId);
    const projections: { fuelType: string; estimatedDays: number; }[] = [];

    for (const item of stationItems) {
      // Calculate average daily consumption from recent transactions
      const recentTransactions = this.transactions.filter(t => 
        t.stationId === stationId && 
        t.fuelType === item.fuelType && 
        t.type === 'outbound' &&
        new Date(t.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      );

      const totalConsumed = recentTransactions.reduce((sum, t) => sum + Math.abs(t.quantity), 0);
      const dailyAverage = totalConsumed / 7; // 7 days

      const estimatedDays = dailyAverage > 0 ? Math.floor(item.currentLevel / dailyAverage) : 365;
      
      projections.push({
        fuelType: item.fuelType,
        estimatedDays: Math.min(estimatedDays, 365) // Cap at 1 year
      });
    }

    return projections;
  }

  private async getTopConsumingStations(limit: number): Promise<any[]> {
    const stationConsumption = new Map<string, number>();

    // Calculate consumption per station from recent transactions
    const recentTransactions = this.transactions.filter(t => 
      t.type === 'outbound' &&
      new Date(t.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );

    for (const transaction of recentTransactions) {
      const current = stationConsumption.get(transaction.stationId) || 0;
      stationConsumption.set(transaction.stationId, current + Math.abs(transaction.quantity));
    }

    // Convert to array and sort
    const sorted = Array.from(stationConsumption.entries())
      .map(([stationId, consumption]) => ({ stationId, consumption }))
      .sort((a, b) => b.consumption - a.consumption)
      .slice(0, limit);

    return sorted;
  }

  private async getFuelTypeDistribution(): Promise<any> {
    const distribution = { gasoline: 0, diesel: 0, premium: 0, electric: 0 };

    for (const item of this.inventory.values()) {
      distribution[item.fuelType] += item.currentLevel;
    }

    return distribution;
  }

  // Start real-time inventory monitoring
  private startInventoryMonitoring(): void {
    setInterval(async () => {
      // Check for low stock and send alerts
      for (const item of this.inventory.values()) {
        if (item.status === 'low' || item.status === 'critical') {
          await this.checkAndSendInventoryAlerts(item);
        }
      }
    }, 30 * 60 * 1000); // Check every 30 minutes

    console.log('Inventory monitoring started');
  }
}

export const inventoryService = new InventoryService();