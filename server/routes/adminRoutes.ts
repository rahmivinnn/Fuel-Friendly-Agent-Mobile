import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser, requireAdminRole } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { analyticsService } from '../services/analyticsService';
import { notificationService } from '../services/notificationService';
import { paymentService } from '../services/paymentService';
import { storage } from '../storage';

const router = Router();

// All admin routes require admin role
router.use(authenticateUser, requireAdminRole);

// Dashboard overview
router.get('/dashboard', async (req, res) => {
  try {
    const [
      realtimeDashboard,
      systemMetrics,
      performanceMetrics
    ] = await Promise.all([
      analyticsService.getRealTimeDashboard(),
      analyticsService.getSystemMetrics('day'),
      analyticsService.getPerformanceMetrics('day')
    ]);

    res.json({
      success: true,
      data: {
        overview: realtimeDashboard,
        metrics: systemMetrics,
        performance: performanceMetrics
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// User management
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, role, status, search } = req.query;
    
    const users = await storage.getAllUsers({
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      role: role as string,
      status: status as string,
      search: search as string
    });

    res.json({
      success: true,
      data: { users }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// Update user status
router.patch('/users/:userId/status', 
  validateRequest({
    body: z.object({
      status: z.enum(['active', 'suspended', 'pending_verification']),
      reason: z.string().optional()
    })
  }),
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { status, reason } = req.body;

      const updated = await storage.updateUserStatus(userId, status, reason);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'User status updated successfully'
      });
    } catch (error) {
      console.error('Update user status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update user status'
      });
    }
  }
);

// Get all orders with filters
router.get('/orders', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      startDate, 
      endDate,
      agentId,
      customerId
    } = req.query;

    const orders = await storage.getAllOrders({
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      status: status as string,
      startDate: startDate as string,
      endDate: endDate as string,
      agentId: agentId as string,
      customerId: customerId as string
    });

    res.json({
      success: true,
      data: { orders }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders'
    });
  }
});

// Update order status (admin override)
router.patch('/orders/:orderId/status',
  validateRequest({
    body: z.object({
      status: z.enum(['pending', 'confirmed', 'in_progress', 'completed', 'cancelled']),
      reason: z.string().optional()
    })
  }),
  async (req, res) => {
    try {
      const { orderId } = req.params;
      const { status, reason } = req.body;

      const updated = await storage.updateOrderStatus(orderId, status, reason);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      res.json({
        success: true,
        message: 'Order status updated successfully'
      });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update order status'
      });
    }
  }
);

// System analytics
router.get('/analytics/system', async (req, res) => {
  try {
    const { timeRange = 'week' } = req.query;
    
    const [
      systemMetrics,
      performanceMetrics,
      revenueAnalytics,
      operationalAnalytics
    ] = await Promise.all([
      analyticsService.getSystemMetrics(timeRange as any),
      analyticsService.getPerformanceMetrics(timeRange as any),
      analyticsService.getRevenueAnalytics(timeRange as any),
      analyticsService.getOperationalAnalytics(timeRange as any)
    ]);

    res.json({
      success: true,
      data: {
        system: systemMetrics,
        performance: performanceMetrics,
        revenue: revenueAnalytics,
        operational: operationalAnalytics
      }
    });
  } catch (error) {
    console.error('System analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system analytics'
    });
  }
});

// Agent management
router.get('/agents', async (req, res) => {
  try {
    const { page = 1, limit = 20, status, location } = req.query;
    
    const agents = await storage.getAllAgents({
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      status: status as string,
      location: location as string
    });

    res.json({
      success: true,
      data: { agents }
    });
  } catch (error) {
    console.error('Get agents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch agents'
    });
  }
});

// Agent verification
router.post('/agents/:agentId/verify',
  validateRequest({
    body: z.object({
      approved: z.boolean(),
      notes: z.string().optional()
    })
  }),
  async (req, res) => {
    try {
      const { agentId } = req.params;
      const { approved, notes } = req.body;

      const result = await storage.verifyAgent(agentId, approved, notes);
      
      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Agent not found'
        });
      }

      res.json({
        success: true,
        message: `Agent ${approved ? 'approved' : 'rejected'} successfully`
      });
    } catch (error) {
      console.error('Agent verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to verify agent'
      });
    }
  }
);

// Send bulk notifications
router.post('/notifications/broadcast',
  validateRequest({
    body: z.object({
      userIds: z.array(z.string()).optional(),
      userType: z.enum(['all', 'customers', 'agents']).optional(),
      title: z.string(),
      message: z.string(),
      type: z.string().optional(),
      data: z.any().optional()
    })
  }),
  async (req, res) => {
    try {
      const { userIds, userType, title, message, type, data } = req.body;

      let targetUsers = userIds;
      
      if (!userIds && userType) {
        targetUsers = await storage.getUserIdsByType(userType);
      }

      if (!targetUsers || targetUsers.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No target users specified'
        });
      }

      await notificationService.sendBulkNotification(targetUsers, {
        title,
        body: message,
        data: { type, ...data }
      });

      res.json({
        success: true,
        message: `Notification sent to ${targetUsers.length} users`
      });
    } catch (error) {
      console.error('Broadcast notification error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to send broadcast notification'
      });
    }
  }
);

// Payment analytics
router.get('/payments/analytics', async (req, res) => {
  try {
    const { timeRange = 'month', currency } = req.query;
    
    const paymentAnalytics = await storage.getPaymentAnalytics({
      timeRange: timeRange as string,
      currency: currency as string
    });

    res.json({
      success: true,
      data: { analytics: paymentAnalytics }
    });
  } catch (error) {
    console.error('Payment analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment analytics'
    });
  }
});

// Process refunds
router.post('/payments/:paymentId/refund',
  validateRequest({
    body: z.object({
      amount: z.number().positive().optional(),
      reason: z.string()
    })
  }),
  async (req, res) => {
    try {
      const { paymentId } = req.params;
      const { amount, reason } = req.body;

      const success = await paymentService.processRefund({
        paymentId,
        amount: amount ? Math.round(amount * 100) : undefined,
        reason,
        requestedBy: req.user.userId
      });

      if (success) {
        res.json({
          success: true,
          message: 'Refund processed successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Refund processing failed'
        });
      }
    } catch (error) {
      console.error('Process refund error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process refund'
      });
    }
  }
);

// System configuration
router.get('/config', async (req, res) => {
  try {
    const config = await storage.getSystemConfiguration();
    
    res.json({
      success: true,
      data: { config }
    });
  } catch (error) {
    console.error('Get config error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system configuration'
    });
  }
});

// Update system configuration
router.patch('/config',
  validateRequest({
    body: z.object({
      maintenance_mode: z.boolean().optional(),
      max_orders_per_agent: z.number().optional(),
      default_delivery_radius: z.number().optional(),
      emergency_contact: z.string().optional(),
      support_email: z.string().email().optional()
    })
  }),
  async (req, res) => {
    try {
      const updates = req.body;
      
      const updated = await storage.updateSystemConfiguration(updates);
      
      res.json({
        success: true,
        message: 'System configuration updated successfully',
        data: { config: updated }
      });
    } catch (error) {
      console.error('Update config error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update system configuration'
      });
    }
  }
);

// Export analytics data
router.post('/export/analytics',
  validateRequest({
    body: z.object({
      startDate: z.string(),
      endDate: z.string(),
      includeDetails: z.boolean().optional()
    })
  }),
  async (req, res) => {
    try {
      const { startDate, endDate, includeDetails } = req.body;
      
      const exportData = await analyticsService.exportAnalytics(
        new Date(startDate),
        new Date(endDate),
        includeDetails
      );

      res.json({
        success: true,
        data: exportData
      });
    } catch (error) {
      console.error('Export analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to export analytics'
      });
    }
  }
);

// System logs
router.get('/logs', async (req, res) => {
  try {
    const { level = 'all', limit = 100, startDate, endDate } = req.query;
    
    const logs = await storage.getSystemLogs({
      level: level as string,
      limit: parseInt(limit as string),
      startDate: startDate as string,
      endDate: endDate as string
    });

    res.json({
      success: true,
      data: { logs }
    });
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system logs'
    });
  }
});

export default router;