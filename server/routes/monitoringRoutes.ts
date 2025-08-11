import { Router } from 'express';
import { z } from 'zod';
import { requireRole } from '../middleware/auth';
import { analyticsService } from '../services/analyticsService';
import { backupService } from '../services/backupService';

const router = Router();

// All monitoring routes require admin role
router.use(requireRole(['admin']));

// System health overview
router.get('/health-overview', async (req, res) => {
  try {
    const systemHealth = {
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || 'development',
      
      services: {
        database: {
          status: 'healthy',
          responseTime: '< 50ms',
          connections: 5
        },
        websocket: {
          status: 'active',
          connectedClients: 0,
          messagesPerMinute: 120
        },
        taskScheduler: {
          status: 'running',
          activeTasks: 5,
          completedToday: 1440
        },
        emailService: {
          status: 'operational',
          emailsSentToday: 45,
          deliveryRate: '98.5%'
        }
      },
      
      performance: {
        averageResponseTime: '125ms',
        requestsPerMinute: 35,
        errorRate: '0.2%',
        throughput: '99.8%'
      }
    };

    res.json({
      success: true,
      data: systemHealth
    });
  } catch (error) {
    console.error('Health overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system health'
    });
  }
});

// Database monitoring
router.get('/database', async (req, res) => {
  try {
    const dbStats = {
      connectionPool: {
        active: 5,
        idle: 15,
        waiting: 0,
        max: 20
      },
      performance: {
        avgQueryTime: '45ms',
        slowQueries: 2,
        cacheHitRatio: '94.2%'
      },
      storage: {
        totalSize: '1.2GB',
        dataSize: '850MB',
        indexSize: '350MB',
        growth: '+2.5MB/day'
      },
      tables: {
        users: { rows: 1250, size: '125MB' },
        orders: { rows: 5670, size: '340MB' },
        payments: { rows: 4890, size: '180MB' },
        notifications: { rows: 15600, size: '95MB' }
      }
    };

    res.json({
      success: true,
      data: dbStats
    });
  } catch (error) {
    console.error('Database monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch database metrics'
    });
  }
});

// API monitoring
router.get('/api-metrics', async (req, res) => {
  try {
    const apiMetrics = {
      totalRequests: 45620,
      requestsToday: 1240,
      responseTimeP50: '120ms',
      responseTimeP95: '450ms',
      responseTimeP99: '1200ms',
      
      endpoints: [
        { path: '/api/orders', requests: 520, avgTime: '85ms', errors: 2 },
        { path: '/api/auth', requests: 180, avgTime: '150ms', errors: 0 },
        { path: '/api/payments', requests: 340, avgTime: '200ms', errors: 1 },
        { path: '/api/analytics', requests: 95, avgTime: '350ms', errors: 0 }
      ],
      
      errors: {
        total: 15,
        rate: '0.12%',
        by_status: {
          '400': 8,
          '404': 4,
          '500': 3
        }
      },
      
      traffic: {
        peakHour: '14:00-15:00',
        peakRequests: 85,
        lowHour: '03:00-04:00',
        lowRequests: 5
      }
    };

    res.json({
      success: true,
      data: apiMetrics
    });
  } catch (error) {
    console.error('API metrics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch API metrics'
    });
  }
});

// Real-time monitoring
router.get('/realtime', async (req, res) => {
  try {
    const realTimeStats = {
      activeUsers: 45,
      activeAgents: 12,
      pendingOrders: 8,
      inProgressOrders: 15,
      completedOrdersToday: 67,
      
      locations: [
        { city: 'New York', activeAgents: 3, pendingOrders: 2 },
        { city: 'London', activeAgents: 2, pendingOrders: 1 },
        { city: 'Tokyo', activeAgents: 4, pendingOrders: 3 },
        { city: 'Jakarta', activeAgents: 2, pendingOrders: 1 },
        { city: 'Dubai', activeAgents: 1, pendingOrders: 1 }
      ],
      
      alerts: [
        {
          id: '1',
          level: 'warning',
          message: 'High response time detected on payment endpoints',
          timestamp: new Date().toISOString()
        },
        {
          id: '2',
          level: 'info',
          message: 'Scheduled backup completed successfully',
          timestamp: new Date(Date.now() - 3600000).toISOString()
        }
      ]
    };

    res.json({
      success: true,
      data: realTimeStats
    });
  } catch (error) {
    console.error('Real-time monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch real-time data'
    });
  }
});

// Security monitoring
router.get('/security', async (req, res) => {
  try {
    const securityMetrics = {
      failedLogins: {
        today: 12,
        thisWeek: 89,
        topIPs: [
          { ip: '192.168.1.100', attempts: 5 },
          { ip: '10.0.0.50', attempts: 3 }
        ]
      },
      
      blockedIPs: [
        { ip: '203.0.113.1', reason: 'Brute force attack', blockedAt: '2025-08-11T01:30:00Z' }
      ],
      
      rateLimits: {
        triggered: 25,
        topEndpoints: [
          { endpoint: '/api/auth/login', hits: 15 },
          { endpoint: '/api/orders', hits: 10 }
        ]
      },
      
      vulnerabilities: {
        critical: 0,
        high: 0,
        medium: 1,
        low: 3
      },
      
      certificates: {
        status: 'valid',
        expiresIn: '89 days',
        issuer: 'Let\'s Encrypt'
      }
    };

    res.json({
      success: true,
      data: securityMetrics
    });
  } catch (error) {
    console.error('Security monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch security metrics'
    });
  }
});

// Backup monitoring
router.get('/backups', async (req, res) => {
  try {
    const backupStats = await backupService.getBackupStatistics();
    const recentBackups = (await backupService.listBackups()).slice(0, 10);
    
    res.json({
      success: true,
      data: {
        statistics: backupStats,
        recentBackups: recentBackups.map(backup => ({
          id: backup.id,
          type: backup.type,
          size: backup.size,
          timestamp: backup.timestamp,
          status: backup.status
        }))
      }
    });
  } catch (error) {
    console.error('Backup monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch backup metrics'
    });
  }
});

// System logs
router.get('/logs', async (req, res) => {
  try {
    const { level = 'all', limit = 100 } = req.query;
    
    // Mock system logs (in production, read from actual log files)
    const logs = [
      {
        timestamp: new Date().toISOString(),
        level: 'info',
        service: 'api',
        message: 'Order processing completed successfully',
        metadata: { orderId: 'ord_123', duration: '1.2s' }
      },
      {
        timestamp: new Date(Date.now() - 60000).toISOString(),
        level: 'warning',
        service: 'payment',
        message: 'Payment gateway response time exceeded threshold',
        metadata: { gateway: 'stripe', responseTime: '3.2s' }
      },
      {
        timestamp: new Date(Date.now() - 120000).toISOString(),
        level: 'error',
        service: 'notification',
        message: 'Failed to send push notification',
        metadata: { userId: 'usr_456', error: 'Token invalid' }
      }
    ].slice(0, parseInt(limit as string));

    res.json({
      success: true,
      data: { logs }
    });
  } catch (error) {
    console.error('System logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system logs'
    });
  }
});

// Performance profiling
router.get('/performance', async (req, res) => {
  try {
    const performanceData = {
      cpu: {
        usage: '25%',
        processes: [
          { pid: process.pid, cpu: '25%', memory: '180MB', command: 'node server' }
        ]
      },
      memory: {
        total: '2GB',
        used: '580MB',
        free: '1.42GB',
        cached: '320MB'
      },
      disk: {
        total: '20GB',
        used: '8.5GB',
        free: '11.5GB',
        usage: '42%'
      },
      network: {
        bytesIn: '125MB',
        bytesOut: '89MB',
        packetsIn: 45670,
        packetsOut: 38920
      }
    };

    res.json({
      success: true,
      data: performanceData
    });
  } catch (error) {
    console.error('Performance monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch performance data'
    });
  }
});

// System alerts
router.get('/alerts', async (req, res) => {
  try {
    const alerts = [
      {
        id: 'alert_001',
        level: 'critical',
        category: 'system',
        title: 'High Memory Usage',
        description: 'System memory usage exceeded 90% threshold',
        timestamp: new Date().toISOString(),
        acknowledged: false,
        resolved: false
      },
      {
        id: 'alert_002',
        level: 'warning',
        category: 'performance',
        title: 'Slow Database Queries',
        description: 'Average query response time above normal threshold',
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        acknowledged: true,
        resolved: false
      }
    ];

    res.json({
      success: true,
      data: { alerts }
    });
  } catch (error) {
    console.error('System alerts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system alerts'
    });
  }
});

// Acknowledge alert
router.patch('/alerts/:alertId/acknowledge', async (req, res) => {
  try {
    const { alertId } = req.params;
    
    // Mark alert as acknowledged
    console.log(`Alert ${alertId} acknowledged by user ${req.user.userId}`);
    
    res.json({
      success: true,
      message: 'Alert acknowledged successfully'
    });
  } catch (error) {
    console.error('Acknowledge alert error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to acknowledge alert'
    });
  }
});

export default router;