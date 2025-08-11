import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { db } from '../db';
import { orders, drivers, fuelStations } from '@shared/schema';
import { sql, eq, and, gte, desc, count } from 'drizzle-orm';

const router = Router();

// Analytics endpoint for admin dashboard
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, country } = req.query;
    
    // Get total orders count
    const totalOrdersResult = await db.select({ count: count() }).from(orders);
    const totalOrders = totalOrdersResult[0]?.count || 0;

    // Get pending orders count
    const pendingOrders = await storage.getPendingOrders();
    const pendingCount = pendingOrders.length;

    // Get active drivers count
    const activeDriversResult = await db.select({ count: count() })
      .from(drivers)
      .where(eq(drivers.isActive, true));
    const activeDrivers = activeDriversResult[0]?.count || 0;

    // Get total fuel stations count
    const stationsResult = await db.select({ count: count() }).from(fuelStations);
    const totalStations = stationsResult[0]?.count || 0;

    // Calculate revenue (simulated)
    const revenueResult = await db.select({
      totalRevenue: sql<number>`SUM(CAST(${orders.totalAmount} AS NUMERIC))`
    }).from(orders);
    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    // Get recent orders
    const recentOrders = await db.select()
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(10);

    // Get orders by status
    const ordersByStatus = await db.select({
      status: orders.status,
      count: count()
    })
    .from(orders)
    .groupBy(orders.status);

    res.json({
      success: true,
      data: {
        overview: {
          totalOrders,
          pendingOrders: pendingCount,
          activeDrivers,
          totalStations,
          totalRevenue: Math.round(totalRevenue * 100) / 100
        },
        ordersByStatus: ordersByStatus.reduce((acc, item) => {
          acc[item.status] = item.count;
          return acc;
        }, {} as Record<string, number>),
        recentOrders: recentOrders.map(order => ({
          id: order.id,
          status: order.status,
          totalAmount: parseFloat(order.totalAmount),
          currency: order.currency,
          createdAt: order.createdAt
        })),
        trends: {
          dailyOrders: [], // In real app, calculate daily trends
          weeklyRevenue: [], // In real app, calculate weekly trends
        }
      }
    });
  } catch (error) {
    console.error('Analytics dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics data'
    });
  }
});

// Get driver performance analytics
router.get('/drivers/performance', async (req: Request, res: Response) => {
  try {
    const { driverId, period = '30d' } = req.query;

    let whereClause = sql`1=1`;
    
    if (driverId) {
      whereClause = eq(orders.driverId, driverId as string);
    }

    // Add date filtering based on period
    const periodDays = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - periodDays);

    const performanceData = await db.select({
      driverId: orders.driverId,
      totalOrders: count(),
      totalRevenue: sql<number>`SUM(CAST(${orders.totalAmount} AS NUMERIC))`,
      avgOrderValue: sql<number>`AVG(CAST(${orders.totalAmount} AS NUMERIC))`
    })
    .from(orders)
    .where(and(
      whereClause,
      gte(orders.createdAt, startDate),
      sql`${orders.driverId} IS NOT NULL`
    ))
    .groupBy(orders.driverId);

    // Get driver details
    const driversData = await Promise.all(
      performanceData.map(async (perf) => {
        const driver = await storage.getDriver(perf.driverId!);
        return {
          driver: driver ? {
            id: driver.id,
            fullName: driver.fullName,
            rating: parseFloat(driver.rating || '0'),
            isActive: driver.isActive
          } : null,
          performance: {
            totalOrders: perf.totalOrders,
            totalRevenue: Math.round(perf.totalRevenue * 100) / 100,
            avgOrderValue: Math.round(perf.avgOrderValue * 100) / 100
          }
        };
      })
    );

    res.json({
      success: true,
      data: driversData.filter(item => item.driver !== null)
    });
  } catch (error) {
    console.error('Driver performance analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver performance data'
    });
  }
});

// Get station analytics
router.get('/stations/performance', async (req: Request, res: Response) => {
  try {
    const stationPerformance = await db.select({
      stationId: orders.stationId,
      totalOrders: count(),
      totalRevenue: sql<number>`SUM(CAST(${orders.totalAmount} AS NUMERIC))`
    })
    .from(orders)
    .groupBy(orders.stationId);

    const stationsData = await Promise.all(
      stationPerformance.map(async (perf) => {
        const station = await storage.getFuelStation(perf.stationId);
        return {
          station: station ? {
            id: station.id,
            name: station.name,
            address: station.address,
            city: station.city,
            country: station.country,
            rating: parseFloat(station.rating || '0')
          } : null,
          performance: {
            totalOrders: perf.totalOrders,
            totalRevenue: Math.round(perf.totalRevenue * 100) / 100
          }
        };
      })
    );

    res.json({
      success: true,
      data: stationsData.filter(item => item.station !== null)
    });
  } catch (error) {
    console.error('Station performance analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch station performance data'
    });
  }
});

export default router;