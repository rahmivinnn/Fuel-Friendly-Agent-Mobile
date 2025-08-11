import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser, requireRole } from '../middleware/auth';
import { validateRequest, dateRangeSchema } from '../middleware/validation';
import { analyticsService } from '../services/analyticsService';

const router = Router();

// All analytics routes require authentication
router.use(authenticateUser);

// Real-time dashboard data
router.get('/dashboard', async (req, res) => {
  try {
    const dashboardData = await analyticsService.getRealTimeDashboard();
    
    res.json({
      success: true,
      data: dashboardData
    });
  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// System metrics
router.get('/metrics', 
  validateRequest({
    query: z.object({
      timeRange: z.enum(['day', 'week', 'month', 'year']).optional().default('week')
    })
  }),
  async (req, res) => {
    try {
      const { timeRange } = req.query;
      
      const metrics = await analyticsService.getSystemMetrics(timeRange as any);
      
      res.json({
        success: true,
        data: { metrics }
      });
    } catch (error) {
      console.error('System metrics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch system metrics'
      });
    }
  }
);

// Performance analytics
router.get('/performance',
  validateRequest({
    query: z.object({
      timeRange: z.enum(['day', 'week', 'month']).optional().default('week')
    })
  }),
  async (req, res) => {
    try {
      const { timeRange } = req.query;
      
      const performance = await analyticsService.getPerformanceMetrics(timeRange as any);
      
      res.json({
        success: true,
        data: { performance }
      });
    } catch (error) {
      console.error('Performance analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch performance data'
      });
    }
  }
);

// Revenue analytics
router.get('/revenue',
  validateRequest({
    query: z.object({
      timeRange: z.enum(['month', 'quarter', 'year']).optional().default('month')
    })
  }),
  async (req, res) => {
    try {
      const { timeRange } = req.query;
      
      const revenue = await analyticsService.getRevenueAnalytics(timeRange as any);
      
      res.json({
        success: true,
        data: { revenue }
      });
    } catch (error) {
      console.error('Revenue analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch revenue data'
      });
    }
  }
);

// Agent analytics (restricted to admins and the agent themselves)
router.get('/agents/:agentId?',
  validateRequest({
    query: z.object({
      timeRange: z.enum(['week', 'month', 'quarter']).optional().default('month')
    })
  }),
  async (req, res) => {
    try {
      const { agentId } = req.params;
      const { timeRange } = req.query;
      
      // Check permissions - agents can only see their own data
      if (agentId && req.user.role !== 'admin' && req.user.userId !== agentId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
      
      const analytics = await analyticsService.getAgentAnalytics(
        agentId || (req.user.role === 'agent' ? req.user.userId : undefined),
        timeRange as any
      );
      
      res.json({
        success: true,
        data: { analytics }
      });
    } catch (error) {
      console.error('Agent analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch agent analytics'
      });
    }
  }
);

// Customer analytics (admin only)
router.get('/customers',
  requireRole(['admin']),
  validateRequest({
    query: z.object({
      timeRange: z.enum(['month', 'quarter', 'year']).optional().default('month')
    })
  }),
  async (req, res) => {
    try {
      const { timeRange } = req.query;
      
      const analytics = await analyticsService.getCustomerAnalytics(timeRange as any);
      
      res.json({
        success: true,
        data: { analytics }
      });
    } catch (error) {
      console.error('Customer analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch customer analytics'
      });
    }
  }
);

// Operational analytics (admin only)
router.get('/operations',
  requireRole(['admin']),
  validateRequest({
    query: z.object({
      timeRange: z.enum(['week', 'month']).optional().default('week')
    })
  }),
  async (req, res) => {
    try {
      const { timeRange } = req.query;
      
      const analytics = await analyticsService.getOperationalAnalytics(timeRange as any);
      
      res.json({
        success: true,
        data: { analytics }
      });
    } catch (error) {
      console.error('Operational analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch operational analytics'
      });
    }
  }
);

// Predictive analytics (admin only)
router.get('/predictions',
  requireRole(['admin']),
  validateRequest({
    query: z.object({
      lookAheadDays: z.string().optional().transform(val => val ? parseInt(val) : 7)
    })
  }),
  async (req, res) => {
    try {
      const { lookAheadDays } = req.query;
      
      const predictions = await analyticsService.getPredictiveAnalytics(lookAheadDays);
      
      res.json({
        success: true,
        data: { predictions }
      });
    } catch (error) {
      console.error('Predictive analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch predictions'
      });
    }
  }
);

// Generate reports (admin only)
router.post('/reports',
  requireRole(['admin']),
  validateRequest({
    body: z.object({
      type: z.enum(['daily', 'weekly', 'monthly']),
      format: z.enum(['json', 'csv']).optional().default('json'),
      includeCharts: z.boolean().optional().default(false)
    })
  }),
  async (req, res) => {
    try {
      const { type, format, includeCharts } = req.body;
      
      const report = await analyticsService.generateReport(type, format);
      
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="report_${type}_${new Date().toISOString().split('T')[0]}.csv"`);
        res.send(report);
      } else {
        res.json({
          success: true,
          data: { report }
        });
      }
    } catch (error) {
      console.error('Report generation error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate report'
      });
    }
  }
);

// Export analytics data (admin only)
router.post('/export',
  requireRole(['admin']),
  validateRequest({
    body: z.object({
      startDate: z.string().datetime(),
      endDate: z.string().datetime(),
      includeDetails: z.boolean().optional().default(false),
      tables: z.array(z.string()).optional()
    })
  }),
  async (req, res) => {
    try {
      const { startDate, endDate, includeDetails, tables } = req.body;
      
      const exportData = await analyticsService.exportAnalytics(
        new Date(startDate),
        new Date(endDate),
        includeDetails
      );
      
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="analytics_export_${new Date().toISOString().split('T')[0]}.json"`);
      res.json(exportData);
    } catch (error) {
      console.error('Analytics export error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to export analytics data'
      });
    }
  }
);

// Get analytics summary for current user
router.get('/summary', async (req, res) => {
  try {
    let analytics;
    
    if (req.user.role === 'agent') {
      // Agent-specific summary
      analytics = await analyticsService.getAgentAnalytics(req.user.userId, 'week');
    } else if (req.user.role === 'customer') {
      // Customer-specific summary (basic stats only)
      analytics = {
        totalOrders: 0, // Get from storage
        totalSpent: 0,
        favoriteStation: 'N/A',
        averageRating: 0
      };
    } else if (req.user.role === 'admin') {
      // Admin gets full system overview
      analytics = await analyticsService.getRealTimeDashboard();
    } else {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    res.json({
      success: true,
      data: { analytics }
    });
  } catch (error) {
    console.error('Analytics summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics summary'
    });
  }
});

// Real-time metrics (WebSocket endpoint info)
router.get('/realtime-info', async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        websocketUrl: '/ws',
        availableChannels: [
          'system_metrics',
          'order_updates',
          'agent_locations',
          'performance_stats'
        ],
        refreshInterval: 30000, // 30 seconds
        supportedEvents: [
          'metrics_update',
          'new_order',
          'order_completed',
          'agent_status_change'
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch realtime info'
    });
  }
});

export default router;