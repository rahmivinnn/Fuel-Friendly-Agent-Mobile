import { storage } from '../storage';

interface AnalyticsMetrics {
  totalRevenue: number;
  totalOrders: number;
  activeAgents: number;
  avgDeliveryTime: number;
  customerSatisfaction: number;
  popularFuelTypes: { [key: string]: number };
  busyHours: { [key: string]: number };
  regionStats: { [key: string]: any };
}

interface PerformanceMetrics {
  orderCompletionRate: number;
  averageResponseTime: number;
  cancelationRate: number;
  onTimeDeliveryRate: number;
  agentUtilization: number;
}

interface RevenueAnalytics {
  daily: { date: string; amount: number }[];
  weekly: { week: string; amount: number }[];
  monthly: { month: string; amount: number }[];
  byFuelType: { fuelType: string; amount: number; percentage: number }[];
  byRegion: { region: string; amount: number; percentage: number }[];
}

class AnalyticsService {
  // Get overall system metrics
  async getSystemMetrics(timeRange: 'day' | 'week' | 'month' | 'year' = 'week'): Promise<AnalyticsMetrics> {
    const endDate = new Date();
    const startDate = this.getStartDate(endDate, timeRange);

    const [
      orders,
      agents,
      revenue,
      deliveryTimes,
      ratings,
      fuelTypeStats,
      hourlyStats,
      regionStats
    ] = await Promise.all([
      storage.getOrdersInDateRange(startDate, endDate),
      storage.getActiveAgents(),
      storage.getRevenueInDateRange(startDate, endDate),
      storage.getAverageDeliveryTime(startDate, endDate),
      storage.getAverageRating(startDate, endDate),
      storage.getFuelTypeStatistics(startDate, endDate),
      storage.getHourlyOrderStatistics(startDate, endDate),
      storage.getRegionStatistics(startDate, endDate)
    ]);

    return {
      totalRevenue: revenue,
      totalOrders: orders.length,
      activeAgents: agents.length,
      avgDeliveryTime: deliveryTimes,
      customerSatisfaction: ratings,
      popularFuelTypes: fuelTypeStats,
      busyHours: hourlyStats,
      regionStats: regionStats
    };
  }

  // Get performance metrics
  async getPerformanceMetrics(timeRange: 'day' | 'week' | 'month' = 'week'): Promise<PerformanceMetrics> {
    const endDate = new Date();
    const startDate = this.getStartDate(endDate, timeRange);

    const [
      orders,
      completedOrders,
      cancelledOrders,
      onTimeDeliveries,
      responseData,
      agentData
    ] = await Promise.all([
      storage.getOrdersInDateRange(startDate, endDate),
      storage.getCompletedOrdersInDateRange(startDate, endDate),
      storage.getCancelledOrdersInDateRange(startDate, endDate),
      storage.getOnTimeDeliveriesInDateRange(startDate, endDate),
      storage.getAverageResponseTime(startDate, endDate),
      storage.getAgentUtilizationMetrics(startDate, endDate)
    ]);

    const totalOrders = orders.length;
    const completedCount = completedOrders.length;
    const cancelledCount = cancelledOrders.length;
    const onTimeCount = onTimeDeliveries.length;

    return {
      orderCompletionRate: totalOrders > 0 ? (completedCount / totalOrders) * 100 : 0,
      averageResponseTime: responseData,
      cancelationRate: totalOrders > 0 ? (cancelledCount / totalOrders) * 100 : 0,
      onTimeDeliveryRate: completedCount > 0 ? (onTimeCount / completedCount) * 100 : 0,
      agentUtilization: agentData
    };
  }

  // Get revenue analytics
  async getRevenueAnalytics(timeRange: 'month' | 'quarter' | 'year' = 'month'): Promise<RevenueAnalytics> {
    const endDate = new Date();
    const startDate = this.getStartDate(endDate, timeRange);

    const [
      dailyRevenue,
      weeklyRevenue,
      monthlyRevenue,
      fuelTypeRevenue,
      regionRevenue
    ] = await Promise.all([
      storage.getDailyRevenue(startDate, endDate),
      storage.getWeeklyRevenue(startDate, endDate),
      storage.getMonthlyRevenue(startDate, endDate),
      storage.getRevenueByFuelType(startDate, endDate),
      storage.getRevenueByRegion(startDate, endDate)
    ]);

    const totalRevenue = dailyRevenue.reduce((sum, day) => sum + day.amount, 0);

    return {
      daily: dailyRevenue,
      weekly: weeklyRevenue,
      monthly: monthlyRevenue,
      byFuelType: fuelTypeRevenue.map(item => ({
        ...item,
        percentage: totalRevenue > 0 ? (item.amount / totalRevenue) * 100 : 0
      })),
      byRegion: regionRevenue.map(item => ({
        ...item,
        percentage: totalRevenue > 0 ? (item.amount / totalRevenue) * 100 : 0
      }))
    };
  }

  // Get agent performance analytics
  async getAgentAnalytics(agentId?: string, timeRange: 'week' | 'month' | 'quarter' = 'month') {
    const endDate = new Date();
    const startDate = this.getStartDate(endDate, timeRange);

    const [
      agentStats,
      orderHistory,
      ratings,
      earnings,
      workingHours
    ] = await Promise.all([
      agentId ? storage.getAgentStatistics(agentId, startDate, endDate) : storage.getAllAgentStatistics(startDate, endDate),
      agentId ? storage.getAgentOrderHistory(agentId, startDate, endDate) : null,
      agentId ? storage.getAgentRatings(agentId, startDate, endDate) : null,
      agentId ? storage.getAgentEarnings(agentId, startDate, endDate) : storage.getAllAgentEarnings(startDate, endDate),
      agentId ? storage.getAgentWorkingHours(agentId, startDate, endDate) : null
    ]);

    return {
      agentStats,
      orderHistory,
      ratings,
      earnings,
      workingHours
    };
  }

  // Get customer analytics
  async getCustomerAnalytics(timeRange: 'month' | 'quarter' | 'year' = 'month') {
    const endDate = new Date();
    const startDate = this.getStartDate(endDate, timeRange);

    const [
      newCustomers,
      activeCustomers,
      retentionRate,
      avgOrderValue,
      topCustomers,
      customerSegments
    ] = await Promise.all([
      storage.getNewCustomersInDateRange(startDate, endDate),
      storage.getActiveCustomersInDateRange(startDate, endDate),
      storage.getCustomerRetentionRate(startDate, endDate),
      storage.getAverageOrderValue(startDate, endDate),
      storage.getTopCustomersByRevenue(startDate, endDate, 10),
      storage.getCustomerSegmentAnalysis(startDate, endDate)
    ]);

    return {
      newCustomers: newCustomers.length,
      activeCustomers: activeCustomers.length,
      retentionRate,
      avgOrderValue,
      topCustomers,
      customerSegments
    };
  }

  // Get operational analytics
  async getOperationalAnalytics(timeRange: 'week' | 'month' = 'week') {
    const endDate = new Date();
    const startDate = this.getStartDate(endDate, timeRange);

    const [
      ordersByStatus,
      averageWaitTime,
      peakHours,
      stationUtilization,
      fuelConsumption,
      geographicDistribution
    ] = await Promise.all([
      storage.getOrdersByStatus(startDate, endDate),
      storage.getAverageWaitTime(startDate, endDate),
      storage.getPeakOperatingHours(startDate, endDate),
      storage.getStationUtilization(startDate, endDate),
      storage.getFuelConsumptionStats(startDate, endDate),
      storage.getGeographicOrderDistribution(startDate, endDate)
    ]);

    return {
      ordersByStatus,
      averageWaitTime,
      peakHours,
      stationUtilization,
      fuelConsumption,
      geographicDistribution
    };
  }

  // Generate real-time dashboard data
  async getRealTimeDashboard() {
    const [
      activeOrders,
      availableAgents,
      pendingOrders,
      todayRevenue,
      todayOrders,
      systemHealth
    ] = await Promise.all([
      storage.getActiveOrdersCount(),
      storage.getAvailableAgentsCount(),
      storage.getPendingOrdersCount(),
      storage.getTodayRevenue(),
      storage.getTodayOrdersCount(),
      storage.getSystemHealthStatus()
    ]);

    return {
      activeOrders,
      availableAgents,
      pendingOrders,
      todayRevenue,
      todayOrders,
      systemHealth,
      lastUpdated: new Date().toISOString()
    };
  }

  // Generate predictive analytics
  async getPredictiveAnalytics(lookAheadDays: number = 7) {
    const historicalData = await storage.getHistoricalOrderData(90); // Last 90 days
    
    // Simple prediction algorithm (in production, use more sophisticated ML models)
    const prediction = this.generateSimplePrediction(historicalData, lookAheadDays);
    
    return {
      predictedOrders: prediction.orders,
      predictedRevenue: prediction.revenue,
      recommendedAgentCount: prediction.agentCount,
      forecastAccuracy: prediction.accuracy,
      trends: prediction.trends
    };
  }

  // Generate reports
  async generateReport(type: 'daily' | 'weekly' | 'monthly', format: 'json' | 'csv' = 'json') {
    const reportData = await this.getReportData(type);
    
    if (format === 'csv') {
      return this.convertToCSV(reportData);
    }
    
    return reportData;
  }

  // Export analytics data
  async exportAnalytics(startDate: Date, endDate: Date, includeDetails: boolean = false) {
    const [
      orders,
      revenue,
      agents,
      customers
    ] = await Promise.all([
      storage.getDetailedOrdersInDateRange(startDate, endDate),
      storage.getDetailedRevenueInDateRange(startDate, endDate),
      storage.getAgentPerformanceInDateRange(startDate, endDate),
      storage.getCustomerActivityInDateRange(startDate, endDate)
    ]);

    const exportData = {
      metadata: {
        exportDate: new Date().toISOString(),
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        includeDetails
      },
      summary: {
        totalOrders: orders.length,
        totalRevenue: revenue.total,
        activeAgents: agents.length,
        activeCustomers: customers.length
      },
      data: includeDetails ? {
        orders,
        revenue,
        agents,
        customers
      } : null
    };

    return exportData;
  }

  // Helper methods
  private getStartDate(endDate: Date, timeRange: string): Date {
    const startDate = new Date(endDate);
    
    switch (timeRange) {
      case 'day':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }
    
    return startDate;
  }

  private generateSimplePrediction(historicalData: any[], lookAheadDays: number) {
    // Simple moving average prediction
    const recent = historicalData.slice(-30); // Last 30 days
    const avgOrders = recent.reduce((sum, day) => sum + day.orders, 0) / recent.length;
    const avgRevenue = recent.reduce((sum, day) => sum + day.revenue, 0) / recent.length;
    
    return {
      orders: Array.from({ length: lookAheadDays }, () => Math.round(avgOrders * (0.9 + Math.random() * 0.2))),
      revenue: Array.from({ length: lookAheadDays }, () => Math.round(avgRevenue * (0.9 + Math.random() * 0.2))),
      agentCount: Math.ceil(avgOrders / 10), // Rough estimate
      accuracy: 0.75, // Simulated accuracy
      trends: {
        orders: 'stable',
        revenue: 'growing',
        demand: 'seasonal'
      }
    };
  }

  private async getReportData(type: string) {
    const endDate = new Date();
    const startDate = this.getStartDate(endDate, type);
    
    return await this.getSystemMetrics(type as any);
  }

  private convertToCSV(data: any): string {
    // Simple CSV conversion (in production, use proper CSV library)
    const headers = Object.keys(data);
    const values = Object.values(data);
    
    return [headers.join(','), values.join(',')].join('\n');
  }
}

export const analyticsService = new AnalyticsService();