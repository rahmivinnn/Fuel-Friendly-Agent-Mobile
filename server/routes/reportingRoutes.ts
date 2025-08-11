import { Router } from 'express';
import { z } from 'zod';
import { requireRole } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { reportingService } from '../services/reportingService';

const router = Router();

// All reporting routes require admin or manager role
router.use(requireRole(['admin', 'manager']));

// Get report templates
router.get('/templates',
  validateRequest({
    query: z.object({
      type: z.enum(['financial', 'operational', 'performance', 'compliance', 'custom']).optional()
    })
  }),
  async (req, res) => {
    try {
      const { type } = req.query;
      
      const templates = reportingService.getReportTemplates(type as string);
      
      res.json({
        success: true,
        data: { templates }
      });
    } catch (error) {
      console.error('Get report templates error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch report templates'
      });
    }
  }
);

// Generate report
router.post('/generate',
  validateRequest({
    body: z.object({
      templateId: z.string(),
      dateRange: z.object({
        start: z.string(),
        end: z.string()
      }).optional(),
      customFilters: z.any().optional()
    })
  }),
  async (req, res) => {
    try {
      const { templateId, dateRange, customFilters } = req.body;
      
      const report = await reportingService.generateReport(templateId, {
        dateRange,
        userId: req.user.userId,
        customFilters
      });
      
      res.status(201).json({
        success: true,
        message: 'Report generated successfully',
        data: { report }
      });
    } catch (error) {
      console.error('Generate report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate report'
      });
    }
  }
);

// Generate custom report
router.post('/custom',
  validateRequest({
    body: z.object({
      title: z.string().min(1),
      sections: z.array(z.object({
        id: z.string(),
        title: z.string(),
        type: z.enum(['table', 'chart', 'summary', 'text']),
        dataSource: z.string(),
        filters: z.any().optional(),
        visualization: z.object({
          chartType: z.enum(['bar', 'line', 'pie', 'area']),
          xAxis: z.string(),
          yAxis: z.string()
        }).optional()
      })).min(1),
      dateRange: z.object({
        start: z.string(),
        end: z.string()
      }),
      format: z.enum(['pdf', 'excel', 'csv', 'json'])
    })
  }),
  async (req, res) => {
    try {
      const reportConfig = {
        ...req.body,
        userId: req.user.userId
      };
      
      const report = await reportingService.generateCustomReport(reportConfig);
      
      res.status(201).json({
        success: true,
        message: 'Custom report generated successfully',
        data: { report }
      });
    } catch (error) {
      console.error('Generate custom report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate custom report'
      });
    }
  }
);

// Get generated reports
router.get('/reports',
  validateRequest({
    query: z.object({
      templateId: z.string().optional(),
      status: z.enum(['generating', 'completed', 'failed']).optional(),
      generatedBy: z.string().optional(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      limit: z.string().optional().transform(val => val ? parseInt(val) : 50)
    })
  }),
  async (req, res) => {
    try {
      const filters = req.query;
      
      const reports = reportingService.getGeneratedReports(filters);
      
      res.json({
        success: true,
        data: {
          reports,
          totalCount: reports.length
        }
      });
    } catch (error) {
      console.error('Get generated reports error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch generated reports'
      });
    }
  }
);

// Download report
router.get('/reports/:reportId/download',
  async (req, res) => {
    try {
      const { reportId } = req.params;
      
      const downloadInfo = await reportingService.downloadReport(reportId);
      
      if (!downloadInfo) {
        return res.status(404).json({
          success: false,
          message: 'Report not found or not ready for download'
        });
      }
      
      res.setHeader('Content-Type', downloadInfo.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="report_${reportId}.${downloadInfo.filePath.split('.').pop()}"`);
      
      // In a real implementation, stream the file
      res.json({
        success: true,
        message: 'Report download ready',
        downloadUrl: `/api/reporting/reports/${reportId}/file`
      });
    } catch (error) {
      console.error('Download report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to download report'
      });
    }
  }
);

// Delete report
router.delete('/reports/:reportId',
  async (req, res) => {
    try {
      const { reportId } = req.params;
      
      const success = await reportingService.deleteReport(reportId);
      
      if (success) {
        res.json({
          success: true,
          message: 'Report deleted successfully'
        });
      } else {
        res.status(404).json({
          success: false,
          message: 'Report not found'
        });
      }
    } catch (error) {
      console.error('Delete report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete report'
      });
    }
  }
);

// Schedule report
router.post('/schedule',
  validateRequest({
    body: z.object({
      templateId: z.string(),
      frequency: z.enum(['daily', 'weekly', 'monthly']),
      time: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/), // HH:MM format
      recipients: z.array(z.string().email()).optional()
    })
  }),
  async (req, res) => {
    try {
      const { templateId, frequency, time, recipients } = req.body;
      
      const success = await reportingService.scheduleReport(templateId, {
        frequency,
        time,
        recipients
      });
      
      if (success) {
        res.json({
          success: true,
          message: 'Report scheduled successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Failed to schedule report'
        });
      }
    } catch (error) {
      console.error('Schedule report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to schedule report'
      });
    }
  }
);

// Get report statistics
router.get('/statistics',
  async (req, res) => {
    try {
      const statistics = await reportingService.getReportStatistics();
      
      res.json({
        success: true,
        data: { statistics }
      });
    } catch (error) {
      console.error('Get report statistics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch report statistics'
      });
    }
  }
);

// Get available data sources
router.get('/data-sources',
  async (req, res) => {
    try {
      const dataSources = [
        {
          id: 'payments',
          name: 'Payment Data',
          description: 'Transaction and payment information',
          fields: ['date', 'amount', 'currency', 'method', 'status', 'customer_id']
        },
        {
          id: 'orders',
          name: 'Order Data',
          description: 'Fuel delivery orders and logistics',
          fields: ['id', 'customer', 'fuel_type', 'quantity', 'status', 'delivery_date', 'agent_id']
        },
        {
          id: 'agents',
          name: 'Agent Performance',
          description: 'Agent performance metrics and statistics',
          fields: ['id', 'name', 'deliveries', 'rating', 'efficiency', 'earnings']
        },
        {
          id: 'inventory',
          name: 'Inventory Levels',
          description: 'Fuel station inventory and stock levels',
          fields: ['station', 'fuel_type', 'level', 'capacity', 'status', 'last_updated']
        },
        {
          id: 'customers',
          name: 'Customer Data',
          description: 'Customer profiles and order history',
          fields: ['id', 'name', 'email', 'total_orders', 'total_spent', 'last_order']
        },
        {
          id: 'transactions',
          name: 'Transaction Logs',
          description: 'Detailed transaction and audit logs',
          fields: ['id', 'type', 'amount', 'status', 'timestamp', 'user_id', 'details']
        },
        {
          id: 'security_logs',
          name: 'Security Events',
          description: 'Security incidents and monitoring logs',
          fields: ['timestamp', 'event_type', 'severity', 'user_id', 'ip_address', 'description']
        },
        {
          id: 'compliance',
          name: 'Compliance Metrics',
          description: 'Regulatory compliance tracking',
          fields: ['date', 'regulation', 'status', 'score', 'findings', 'actions']
        }
      ];
      
      res.json({
        success: true,
        data: { dataSources }
      });
    } catch (error) {
      console.error('Get data sources error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch data sources'
      });
    }
  }
);

// Preview report data
router.post('/preview',
  validateRequest({
    body: z.object({
      dataSource: z.string(),
      filters: z.any().optional(),
      dateRange: z.object({
        start: z.string(),
        end: z.string()
      }).optional(),
      limit: z.number().optional().default(10)
    })
  }),
  async (req, res) => {
    try {
      const { dataSource, filters, dateRange, limit } = req.body;
      
      // Mock preview data based on data source
      let previewData: any[] = [];
      
      switch (dataSource) {
        case 'payments':
          previewData = [
            { date: '2025-08-10', amount: 125.50, currency: 'USD', method: 'credit_card', status: 'completed' },
            { date: '2025-08-09', amount: 89.25, currency: 'USD', method: 'paypal', status: 'completed' }
          ];
          break;
        case 'orders':
          previewData = [
            { id: 'ord_001', customer: 'John Doe', fuel_type: 'gasoline', quantity: 50, status: 'completed' },
            { id: 'ord_002', customer: 'Jane Smith', fuel_type: 'diesel', quantity: 75, status: 'in_progress' }
          ];
          break;
        case 'agents':
          previewData = [
            { id: 'agent_001', name: 'Agent Alpha', deliveries: 25, rating: 4.8, efficiency: 92 },
            { id: 'agent_002', name: 'Agent Beta', deliveries: 32, rating: 4.6, efficiency: 89 }
          ];
          break;
        default:
          previewData = [{ message: `No preview available for ${dataSource}` }];
      }
      
      res.json({
        success: true,
        data: {
          dataSource,
          previewData: previewData.slice(0, limit),
          totalAvailable: previewData.length
        }
      });
    } catch (error) {
      console.error('Preview report data error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to preview report data'
      });
    }
  }
);

export default router;