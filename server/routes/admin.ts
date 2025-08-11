import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { db } from '../db';
import { orders, drivers, fuelStations, users } from '@shared/schema';
import { count, eq, sql, desc } from 'drizzle-orm';

const router = Router();

// Admin dashboard overview
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    // Get system statistics
    const [
      totalUsersResult,
      totalDriversResult,
      totalStationsResult,
      totalOrdersResult,
      pendingOrdersResult,
      activeDriversResult
    ] = await Promise.all([
      db.select({ count: count() }).from(users),
      db.select({ count: count() }).from(drivers),
      db.select({ count: count() }).from(fuelStations),
      db.select({ count: count() }).from(orders),
      db.select({ count: count() }).from(orders).where(eq(orders.status, 'pending')),
      db.select({ count: count() }).from(drivers).where(eq(drivers.isActive, true))
    ]);

    // Calculate total revenue
    const revenueResult = await db.select({
      totalRevenue: sql<number>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)`
    }).from(orders).where(eq(orders.paymentStatus, 'completed'));

    // Get recent activity
    const recentOrders = await db.select({
      id: orders.id,
      status: orders.status,
      totalAmount: orders.totalAmount,
      currency: orders.currency,
      createdAt: orders.createdAt
    })
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(10);

    // System health metrics
    const systemHealth = {
      memoryUsage: process.memoryUsage(),
      uptime: process.uptime(),
      nodeVersion: process.version,
      platform: process.platform
    };

    res.json({
      success: true,
      data: {
        statistics: {
          totalUsers: totalUsersResult[0]?.count || 0,
          totalDrivers: totalDriversResult[0]?.count || 0,
          totalStations: totalStationsResult[0]?.count || 0,
          totalOrders: totalOrdersResult[0]?.count || 0,
          pendingOrders: pendingOrdersResult[0]?.count || 0,
          activeDrivers: activeDriversResult[0]?.count || 0,
          totalRevenue: Math.round((revenueResult[0]?.totalRevenue || 0) * 100) / 100
        },
        recentActivity: recentOrders.map(order => ({
          id: order.id,
          status: order.status,
          amount: parseFloat(order.totalAmount),
          currency: order.currency,
          createdAt: order.createdAt
        })),
        systemHealth: {
          ...systemHealth,
          memoryMB: Math.round(systemHealth.memoryUsage.heapUsed / 1024 / 1024),
          uptimeHours: Math.round(systemHealth.uptime / 3600 * 100) / 100
        }
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin dashboard data'
    });
  }
});

// Get all orders with filtering and pagination
router.get('/orders', async (req: Request, res: Response) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      driverId, 
      startDate, 
      endDate 
    } = req.query;

    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    // Build where conditions
    let whereConditions = sql`1=1`;
    
    if (status) {
      whereConditions = sql`${whereConditions} AND ${orders.status} = ${status}`;
    }
    
    if (driverId) {
      whereConditions = sql`${whereConditions} AND ${orders.driverId} = ${driverId}`;
    }

    // Get orders with pagination
    const ordersData = await db.select()
      .from(orders)
      .where(whereConditions)
      .orderBy(desc(orders.createdAt))
      .limit(parseInt(limit as string))
      .offset(offset);

    // Get total count for pagination
    const totalResult = await db.select({ count: count() })
      .from(orders)
      .where(whereConditions);
    
    const total = totalResult[0]?.count || 0;

    // Enhance orders with driver and station info
    const enhancedOrders = await Promise.all(
      ordersData.map(async (order) => {
        const [driver, station] = await Promise.all([
          order.driverId ? storage.getDriver(order.driverId) : null,
          storage.getFuelStation(order.stationId)
        ]);

        return {
          ...order,
          driver: driver ? {
            id: driver.id,
            fullName: driver.fullName,
            phone: driver.phone,
            rating: parseFloat(driver.rating || '0')
          } : null,
          station: station ? {
            id: station.id,
            name: station.name,
            address: station.address,
            city: station.city
          } : null,
          totalAmount: parseFloat(order.totalAmount),
          quantity: parseFloat(order.quantity),
          pricePerLiter: parseFloat(order.pricePerLiter)
        };
      })
    );

    res.json({
      success: true,
      data: {
        orders: enhancedOrders,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string))
        }
      }
    });
  } catch (error) {
    console.error('Admin orders fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders'
    });
  }
});

// Get all drivers with performance metrics
router.get('/drivers', async (req: Request, res: Response) => {
  try {
    const allDrivers = await db.select().from(drivers).orderBy(desc(drivers.createdAt));

    // Get performance metrics for each driver
    const driversWithMetrics = await Promise.all(
      allDrivers.map(async (driver) => {
        const driverOrders = await storage.getDriverOrders(driver.id);
        const completedOrders = driverOrders.filter(order => order.status === 'completed');
        const totalRevenue = completedOrders.reduce((sum, order) => sum + parseFloat(order.totalAmount), 0);

        return {
          ...driver,
          rating: parseFloat(driver.rating || '0'),
          metrics: {
            totalOrders: driverOrders.length,
            completedOrders: completedOrders.length,
            totalRevenue: Math.round(totalRevenue * 100) / 100,
            successRate: driverOrders.length > 0 ? Math.round((completedOrders.length / driverOrders.length) * 100) : 0
          }
        };
      })
    );

    res.json({
      success: true,
      data: { drivers: driversWithMetrics }
    });
  } catch (error) {
    console.error('Admin drivers fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch drivers'
    });
  }
});

// Update driver status (activate/deactivate)
router.patch('/drivers/:driverId/status', async (req: Request, res: Response) => {
  try {
    const { driverId } = req.params;
    const { isActive } = req.body;

    const driver = await storage.getDriver(driverId);
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    // Update driver status using raw SQL since storage doesn't have this method
    await db.update(drivers)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(drivers.id, driverId));

    res.json({
      success: true,
      message: `Driver ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: {
        driverId,
        isActive
      }
    });
  } catch (error) {
    console.error('Driver status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update driver status'
    });
  }
});

export default router;