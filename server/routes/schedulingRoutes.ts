import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser, requireRole } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { schedulingService } from '../services/schedulingService';

const router = Router();

// All scheduling routes require authentication
router.use(authenticateUser);

// Schedule new delivery
router.post('/deliveries',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    body: z.object({
      orderId: z.string().uuid(),
      preferredDateTime: z.string().optional(),
      priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
      specialRequirements: z.array(z.string()).optional(),
      deliveryLocation: z.object({
        latitude: z.number(),
        longitude: z.number(),
        address: z.string()
      }),
      fuelType: z.enum(['gasoline', 'diesel', 'premium', 'electric']),
      quantity: z.number().positive()
    })
  }),
  async (req, res) => {
    try {
      const orderData = req.body;
      
      const scheduledDelivery = await schedulingService.scheduleDelivery(orderData);
      
      res.status(201).json({
        success: true,
        message: 'Delivery scheduled successfully',
        data: { delivery: scheduledDelivery }
      });
    } catch (error) {
      console.error('Schedule delivery error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to schedule delivery'
      });
    }
  }
);

// Get agent schedule
router.get('/agents/:agentId/schedule',
  async (req, res) => {
    try {
      const { agentId } = req.params;
      const { date } = req.query;
      
      // Check if user can access this schedule
      if (req.user.role !== 'admin' && req.user.userId !== agentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
      
      const schedule = await schedulingService.getAgentSchedule(agentId, date as string);
      
      res.json({
        success: true,
        data: { schedule }
      });
    } catch (error) {
      console.error('Get agent schedule error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch agent schedule'
      });
    }
  }
);

// Reschedule delivery
router.patch('/deliveries/:deliveryId/reschedule',
  requireRole(['admin', 'dispatcher', 'agent']),
  validateRequest({
    body: z.object({
      newDateTime: z.string(),
      reason: z.string().min(5)
    })
  }),
  async (req, res) => {
    try {
      const { deliveryId } = req.params;
      const { newDateTime, reason } = req.body;
      
      const success = await schedulingService.rescheduleDelivery(deliveryId, newDateTime, reason);
      
      if (success) {
        res.json({
          success: true,
          message: 'Delivery rescheduled successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Failed to reschedule delivery'
        });
      }
    } catch (error) {
      console.error('Reschedule delivery error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to reschedule delivery'
      });
    }
  }
);

// Cancel scheduled delivery
router.delete('/deliveries/:deliveryId',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    body: z.object({
      reason: z.string().min(5)
    })
  }),
  async (req, res) => {
    try {
      const { deliveryId } = req.params;
      const { reason } = req.body;
      
      const success = await schedulingService.cancelDelivery(deliveryId, reason);
      
      if (success) {
        res.json({
          success: true,
          message: 'Delivery cancelled successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Failed to cancel delivery'
        });
      }
    } catch (error) {
      console.error('Cancel delivery error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to cancel delivery'
      });
    }
  }
);

// Get schedule analytics
router.get('/analytics',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    query: z.object({
      timeRange: z.enum(['day', 'week', 'month']).optional().default('week')
    })
  }),
  async (req, res) => {
    try {
      const { timeRange } = req.query;
      
      const analytics = await schedulingService.getScheduleAnalytics(timeRange as any);
      
      res.json({
        success: true,
        data: { analytics }
      });
    } catch (error) {
      console.error('Schedule analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch schedule analytics'
      });
    }
  }
);

// Optimize schedules
router.post('/optimize',
  requireRole(['admin']),
  validateRequest({
    body: z.object({
      date: z.string(),
      agentIds: z.array(z.string()).optional(),
      forceOptimization: z.boolean().optional().default(false)
    })
  }),
  async (req, res) => {
    try {
      const { date, agentIds, forceOptimization } = req.body;
      
      const optimizationResult = await schedulingService.optimizeSchedules(date);
      
      res.json({
        success: true,
        message: 'Schedule optimization completed',
        data: { optimization: optimizationResult }
      });
    } catch (error) {
      console.error('Schedule optimization error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to optimize schedules'
      });
    }
  }
);

// Get available time slots
router.get('/slots/available',
  validateRequest({
    query: z.object({
      date: z.string(),
      location: z.string(),
      fuelType: z.string(),
      quantity: z.string().transform(val => parseInt(val)),
      duration: z.string().optional().transform(val => val ? parseInt(val) : 60)
    })
  }),
  async (req, res) => {
    try {
      const { date, location, fuelType, quantity, duration } = req.query;
      
      // Mock available slots - in production this would use the scheduling service
      const availableSlots = [
        {
          startTime: '09:00',
          endTime: '10:00',
          agentId: 'agent_001',
          agentName: 'John Doe',
          estimatedCost: 45.50,
          confidence: 95
        },
        {
          startTime: '11:30',
          endTime: '12:30',
          agentId: 'agent_002',
          agentName: 'Jane Smith',
          estimatedCost: 42.00,
          confidence: 88
        },
        {
          startTime: '14:00',
          endTime: '15:00',
          agentId: 'agent_003',
          agentName: 'Mike Johnson',
          estimatedCost: 48.25,
          confidence: 92
        }
      ];
      
      res.json({
        success: true,
        data: {
          date,
          location,
          fuelType,
          quantity,
          availableSlots
        }
      });
    } catch (error) {
      console.error('Get available slots error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch available time slots'
      });
    }
  }
);

// Get scheduling conflicts
router.get('/conflicts',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    query: z.object({
      date: z.string().optional(),
      agentId: z.string().optional()
    })
  }),
  async (req, res) => {
    try {
      const { date, agentId } = req.query;
      
      // Mock conflicts data - in production this would analyze actual schedules
      const conflicts = [
        {
          id: 'conflict_001',
          type: 'time_overlap',
          severity: 'high',
          affectedDeliveries: ['delivery_001', 'delivery_002'],
          agentId: 'agent_001',
          description: 'Two deliveries scheduled at overlapping times',
          suggestedResolution: 'Reschedule delivery_002 to 15:30',
          timestamp: new Date().toISOString()
        },
        {
          id: 'conflict_002',
          type: 'capacity_exceeded',
          severity: 'medium',
          affectedDeliveries: ['delivery_003'],
          agentId: 'agent_002',
          description: 'Agent workload exceeds recommended capacity',
          suggestedResolution: 'Assign delivery_003 to agent_004',
          timestamp: new Date(Date.now() - 1800000).toISOString()
        }
      ];
      
      res.json({
        success: true,
        data: {
          conflicts: date || agentId ? conflicts.slice(0, 1) : conflicts,
          totalCount: conflicts.length
        }
      });
    } catch (error) {
      console.error('Get scheduling conflicts error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch scheduling conflicts'
      });
    }
  }
);

// Resolve scheduling conflict
router.post('/conflicts/:conflictId/resolve',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    body: z.object({
      resolution: z.enum(['reschedule', 'reassign', 'split', 'cancel']),
      parameters: z.any().optional()
    })
  }),
  async (req, res) => {
    try {
      const { conflictId } = req.params;
      const { resolution, parameters } = req.body;
      
      // Mock conflict resolution
      console.log(`Resolving conflict ${conflictId} with resolution: ${resolution}`);
      
      res.json({
        success: true,
        message: `Conflict resolved using ${resolution} strategy`
      });
    } catch (error) {
      console.error('Resolve conflict error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to resolve conflict'
      });
    }
  }
);

// Bulk schedule operations
router.post('/bulk-operations',
  requireRole(['admin']),
  validateRequest({
    body: z.object({
      operation: z.enum(['reschedule', 'cancel', 'reassign']),
      deliveryIds: z.array(z.string()).min(1),
      parameters: z.any()
    })
  }),
  async (req, res) => {
    try {
      const { operation, deliveryIds, parameters } = req.body;
      
      let successCount = 0;
      let failureCount = 0;
      const results: any[] = [];
      
      for (const deliveryId of deliveryIds) {
        try {
          let result;
          
          switch (operation) {
            case 'reschedule':
              result = await schedulingService.rescheduleDelivery(
                deliveryId, 
                parameters.newDateTime, 
                parameters.reason || 'Bulk reschedule operation'
              );
              break;
            case 'cancel':
              result = await schedulingService.cancelDelivery(
                deliveryId, 
                parameters.reason || 'Bulk cancel operation'
              );
              break;
            case 'reassign':
              // This would be implemented in the scheduling service
              result = true;
              break;
          }
          
          if (result) {
            successCount++;
            results.push({ deliveryId, status: 'success' });
          } else {
            failureCount++;
            results.push({ deliveryId, status: 'failed', error: 'Operation failed' });
          }
        } catch (error) {
          failureCount++;
          results.push({ deliveryId, status: 'failed', error: error.message });
        }
      }
      
      res.json({
        success: true,
        message: `Bulk ${operation} completed`,
        data: {
          operation,
          totalProcessed: deliveryIds.length,
          successCount,
          failureCount,
          results
        }
      });
    } catch (error) {
      console.error('Bulk operations error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to perform bulk operations'
      });
    }
  }
);

// Get schedule recommendations
router.get('/recommendations',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    query: z.object({
      type: z.enum(['efficiency', 'cost', 'customer_satisfaction']).optional().default('efficiency')
    })
  }),
  async (req, res) => {
    try {
      const { type } = req.query;
      
      const recommendations = {
        type,
        timestamp: new Date().toISOString(),
        recommendations: [
          {
            id: 'rec_001',
            priority: 'high',
            category: 'route_optimization',
            title: 'Optimize route for Agent John Doe',
            description: 'Current route can be optimized to save 15 minutes and 8km',
            estimatedSavings: {
              time: 15, // minutes
              distance: 8, // km
              cost: 12.50 // currency
            },
            implementation: 'Auto-apply optimized route',
            confidence: 0.89
          },
          {
            id: 'rec_002',
            priority: 'medium',
            category: 'workload_balancing',
            title: 'Balance workload between agents',
            description: 'Agent Smith has 25% less workload than optimal capacity',
            estimatedSavings: {
              time: 30,
              cost: 45.00
            },
            implementation: 'Reassign 2 deliveries to Agent Smith',
            confidence: 0.76
          },
          {
            id: 'rec_003',
            priority: 'low',
            category: 'customer_preference',
            title: 'Schedule delivery during preferred hours',
            description: 'Customer prefers afternoon deliveries for better availability',
            estimatedSavings: {
              customerSatisfaction: 15 // percentage increase
            },
            implementation: 'Reschedule to 2-4 PM window',
            confidence: 0.65
          }
        ],
        metrics: {
          potentialTimeSavings: 45, // minutes per day
          potentialCostSavings: 57.50, // currency per day
          customerSatisfactionImpact: 8 // percentage points
        }
      };
      
      res.json({
        success: true,
        data: recommendations
      });
    } catch (error) {
      console.error('Get recommendations error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch schedule recommendations'
      });
    }
  }
);

export default router;