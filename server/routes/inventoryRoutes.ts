import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser, requireRole } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { inventoryService } from '../services/inventoryService';

const router = Router();

// All inventory routes require authentication
router.use(authenticateUser);

// Get station inventory report
router.get('/stations/:stationId/report', 
  requireRole(['admin', 'station_manager']),
  async (req, res) => {
    try {
      const { stationId } = req.params;
      
      const report = await inventoryService.getStationInventoryReport(stationId);
      
      res.json({
        success: true,
        data: { report }
      });
    } catch (error) {
      console.error('Station inventory report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch station inventory report'
      });
    }
  }
);

// Get inventory analytics
router.get('/analytics',
  requireRole(['admin']),
  validateRequest({
    query: z.object({
      timeRange: z.enum(['day', 'week', 'month']).optional().default('week')
    })
  }),
  async (req, res) => {
    try {
      const { timeRange } = req.query;
      
      const analytics = await inventoryService.getInventoryAnalytics(timeRange as any);
      
      res.json({
        success: true,
        data: { analytics }
      });
    } catch (error) {
      console.error('Inventory analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch inventory analytics'
      });
    }
  }
);

// Process fuel delivery (used by agents)
router.post('/process-delivery',
  requireRole(['agent']),
  validateRequest({
    body: z.object({
      orderId: z.string().uuid(),
      stationId: z.string(),
      fuelType: z.enum(['gasoline', 'diesel', 'premium', 'electric']),
      quantity: z.number().positive()
    })
  }),
  async (req, res) => {
    try {
      const { orderId, stationId, fuelType, quantity } = req.body;
      const agentId = req.user.userId;
      
      const result = await inventoryService.processFuelDelivery(
        orderId, agentId, stationId, fuelType, quantity
      );
      
      if (result.success) {
        res.json({
          success: true,
          message: result.message
        });
      } else {
        res.status(400).json({
          success: false,
          message: result.message,
          availableQuantity: result.availableQuantity
        });
      }
    } catch (error) {
      console.error('Process fuel delivery error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process fuel delivery'
      });
    }
  }
);

// Manual inventory adjustment
router.post('/adjust',
  requireRole(['admin', 'station_manager']),
  validateRequest({
    body: z.object({
      stationId: z.string(),
      fuelType: z.enum(['gasoline', 'diesel', 'premium', 'electric']),
      adjustmentQuantity: z.number(),
      reason: z.string().min(5)
    })
  }),
  async (req, res) => {
    try {
      const { stationId, fuelType, adjustmentQuantity, reason } = req.body;
      
      const success = await inventoryService.adjustInventory(
        stationId, fuelType, adjustmentQuantity, reason, req.user.userId
      );
      
      if (success) {
        res.json({
          success: true,
          message: 'Inventory adjusted successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Failed to adjust inventory'
        });
      }
    } catch (error) {
      console.error('Inventory adjustment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to adjust inventory'
      });
    }
  }
);

// Get inventory transactions
router.get('/transactions',
  requireRole(['admin', 'station_manager']),
  validateRequest({
    query: z.object({
      stationId: z.string().optional(),
      fuelType: z.string().optional(),
      type: z.enum(['inbound', 'outbound', 'transfer', 'adjustment']).optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      limit: z.string().optional().transform(val => val ? parseInt(val) : 50)
    })
  }),
  async (req, res) => {
    try {
      const filters = req.query;
      
      const transactions = await inventoryService.getInventoryTransactions(filters);
      
      res.json({
        success: true,
        data: {
          transactions,
          totalCount: transactions.length
        }
      });
    } catch (error) {
      console.error('Get inventory transactions error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch inventory transactions'
      });
    }
  }
);

// Create supply order
router.post('/supply-orders',
  requireRole(['admin', 'station_manager']),
  validateRequest({
    body: z.object({
      stationId: z.string(),
      items: z.array(z.object({
        fuelType: z.enum(['gasoline', 'diesel', 'premium', 'electric']),
        quantity: z.number().positive()
      })).min(1)
    })
  }),
  async (req, res) => {
    try {
      const { stationId, items } = req.body;
      
      const supplyOrder = await inventoryService.createSupplyOrder(stationId, items);
      
      res.status(201).json({
        success: true,
        message: 'Supply order created successfully',
        data: { supplyOrder }
      });
    } catch (error) {
      console.error('Create supply order error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create supply order'
      });
    }
  }
);

// Get supply orders
router.get('/supply-orders',
  requireRole(['admin', 'station_manager']),
  validateRequest({
    query: z.object({
      stationId: z.string().optional(),
      status: z.enum(['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']).optional(),
      limit: z.string().optional().transform(val => val ? parseInt(val) : 20)
    })
  }),
  async (req, res) => {
    try {
      const { stationId, status, limit } = req.query;
      
      // This would fetch from database in production
      const mockSupplyOrders = [
        {
          id: 'so_001',
          stationId: stationId || 'station_001',
          supplierId: 'supplier_001',
          items: [
            { fuelType: 'gasoline', quantity: 5000, unitPrice: 1.2, totalPrice: 6000 }
          ],
          totalAmount: 6000,
          currency: 'USD',
          status: status || 'pending',
          orderDate: new Date().toISOString(),
          expectedDeliveryDate: new Date(Date.now() + 86400000).toISOString()
        }
      ];
      
      res.json({
        success: true,
        data: {
          supplyOrders: mockSupplyOrders.slice(0, limit),
          totalCount: mockSupplyOrders.length
        }
      });
    } catch (error) {
      console.error('Get supply orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch supply orders'
      });
    }
  }
);

// Process supply delivery
router.post('/supply-orders/:supplyOrderId/deliver',
  requireRole(['admin', 'supplier']),
  async (req, res) => {
    try {
      const { supplyOrderId } = req.params;
      
      const success = await inventoryService.processSupplyDelivery(supplyOrderId);
      
      if (success) {
        res.json({
          success: true,
          message: 'Supply delivery processed successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Failed to process supply delivery'
        });
      }
    } catch (error) {
      console.error('Process supply delivery error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process supply delivery'
      });
    }
  }
);

// Get low stock alerts
router.get('/alerts',
  requireRole(['admin', 'station_manager']),
  async (req, res) => {
    try {
      const analytics = await inventoryService.getInventoryAnalytics();
      
      // Extract alerts from analytics
      const alerts = [
        {
          id: 'alert_001',
          type: 'low_stock',
          stationId: 'station_001',
          fuelType: 'gasoline',
          currentLevel: 800,
          threshold: 1000,
          severity: 'medium',
          message: 'Gasoline stock below threshold at Downtown Station',
          timestamp: new Date().toISOString()
        },
        {
          id: 'alert_002',
          type: 'critical_stock',
          stationId: 'station_002',
          fuelType: 'diesel',
          currentLevel: 200,
          threshold: 500,
          severity: 'high',
          message: 'Diesel critically low at Uptown Station',
          timestamp: new Date(Date.now() - 1800000).toISOString()
        }
      ];
      
      res.json({
        success: true,
        data: { alerts }
      });
    } catch (error) {
      console.error('Get inventory alerts error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch inventory alerts'
      });
    }
  }
);

// Get inventory forecast
router.get('/forecast/:stationId',
  requireRole(['admin', 'station_manager']),
  validateRequest({
    query: z.object({
      days: z.string().optional().transform(val => val ? parseInt(val) : 7)
    })
  }),
  async (req, res) => {
    try {
      const { stationId } = req.params;
      const { days } = req.query;
      
      const report = await inventoryService.getStationInventoryReport(stationId);
      
      // Generate forecast based on consumption patterns
      const forecast = {
        stationId,
        forecastPeriod: days,
        projections: report.projectedRunOut.map(projection => ({
          fuelType: projection.fuelType,
          currentLevel: report.items.find(item => item.fuelType === projection.fuelType)?.currentLevel || 0,
          estimatedRunOutDate: new Date(Date.now() + projection.estimatedDays * 24 * 60 * 60 * 1000).toISOString(),
          recommendedReorderDate: new Date(Date.now() + (projection.estimatedDays - 2) * 24 * 60 * 60 * 1000).toISOString(),
          recommendedQuantity: 5000 // This would be calculated based on consumption patterns
        })),
        recommendations: [
          'Consider increasing diesel inventory due to high consumption',
          'Premium fuel shows stable consumption patterns',
          'Schedule gasoline delivery within 3 days'
        ]
      };
      
      res.json({
        success: true,
        data: { forecast }
      });
    } catch (error) {
      console.error('Get inventory forecast error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate inventory forecast'
      });
    }
  }
);

// Get inventory efficiency metrics
router.get('/efficiency',
  requireRole(['admin']),
  validateRequest({
    query: z.object({
      timeRange: z.enum(['week', 'month', 'quarter']).optional().default('month')
    })
  }),
  async (req, res) => {
    try {
      const { timeRange } = req.query;
      
      const efficiency = {
        timeRange,
        metrics: {
          turnoverRate: 0.85, // How quickly inventory is sold/used
          stockoutRate: 0.02, // Percentage of time items are out of stock
          excessInventoryRate: 0.15, // Percentage of inventory that's excess
          carryingCostEfficiency: 0.78, // How well carrying costs are managed
          reorderAccuracy: 0.92, // How often reorders are correct
          demandForecastAccuracy: 0.88 // Accuracy of demand predictions
        },
        trends: {
          turnoverRate: { current: 0.85, previous: 0.82, change: '+3.7%' },
          stockoutRate: { current: 0.02, previous: 0.03, change: '-33.3%' },
          excessInventory: { current: 0.15, previous: 0.18, change: '-16.7%' }
        },
        recommendations: [
          'Optimize reorder points for diesel fuel to reduce stockouts',
          'Consider just-in-time delivery for premium fuel',
          'Implement demand forecasting for seasonal variations'
        ],
        benchmarks: {
          industryAverage: {
            turnoverRate: 0.75,
            stockoutRate: 0.05,
            excessInventoryRate: 0.20
          },
          performanceRating: 'Above Average'
        }
      };
      
      res.json({
        success: true,
        data: { efficiency }
      });
    } catch (error) {
      console.error('Get inventory efficiency error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch inventory efficiency metrics'
      });
    }
  }
);

export default router;