import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser, requireRole } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { locationService } from '../services/locationService';

const router = Router();

// All location routes require authentication
router.use(authenticateUser);

// Update user location
router.post('/update',
  validateRequest({
    body: z.object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      accuracy: z.number().positive().optional(),
      speed: z.number().min(0).optional(),
      bearing: z.number().min(0).max(360).optional(),
      altitude: z.number().optional()
    })
  }),
  async (req, res) => {
    try {
      const locationData = {
        userId: req.user.userId,
        userType: req.user.role === 'agent' ? 'agent' : 'customer',
        ...req.body,
        timestamp: new Date().toISOString()
      };
      
      const result = await locationService.updateLocation(locationData);
      
      res.json({
        success: result.success,
        alerts: result.alerts || [],
        recommendations: result.recommendations || []
      });
    } catch (error) {
      console.error('Location update error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update location'
      });
    }
  }
);

// Get current locations
router.get('/current',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    query: z.object({
      userType: z.enum(['agent', 'customer']).optional(),
      activeOnly: z.string().optional().transform(val => val !== 'false')
    })
  }),
  async (req, res) => {
    try {
      const { userType, activeOnly } = req.query;
      
      const locations = await locationService.getCurrentLocations(userType as any, activeOnly);
      
      res.json({
        success: true,
        data: {
          locations,
          totalCount: locations.length,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Get current locations error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch current locations'
      });
    }
  }
);

// Get location history
router.get('/history/:userId?',
  validateRequest({
    query: z.object({
      hours: z.string().optional().transform(val => val ? parseInt(val) : 24)
    })
  }),
  async (req, res) => {
    try {
      const userId = req.params.userId || req.user.userId;
      const { hours } = req.query;
      
      // Check permissions
      if (userId !== req.user.userId && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
      
      const history = await locationService.getLocationHistory(userId, hours);
      
      res.json({
        success: true,
        data: {
          userId,
          hours,
          locations: history,
          totalCount: history.length
        }
      });
    } catch (error) {
      console.error('Get location history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch location history'
      });
    }
  }
);

// Find nearby agents
router.get('/nearby-agents',
  validateRequest({
    query: z.object({
      latitude: z.string().transform(val => parseFloat(val)),
      longitude: z.string().transform(val => parseFloat(val)),
      radius: z.string().optional().transform(val => val ? parseInt(val) : 10)
    })
  }),
  async (req, res) => {
    try {
      const { latitude, longitude, radius } = req.query;
      
      const nearbyAgents = await locationService.findNearbyAgents(latitude, longitude, radius);
      
      res.json({
        success: true,
        data: {
          searchLocation: { latitude, longitude },
          radius,
          nearbyAgents,
          totalCount: nearbyAgents.length
        }
      });
    } catch (error) {
      console.error('Find nearby agents error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to find nearby agents'
      });
    }
  }
);

// Start route tracking
router.post('/routes/start',
  requireRole(['admin', 'dispatcher', 'agent']),
  validateRequest({
    body: z.object({
      orderId: z.string().uuid(),
      agentId: z.string().optional(),
      plannedRoute: z.object({
        waypoints: z.array(z.object({
          lat: z.number(),
          lng: z.number()
        })),
        estimatedDistance: z.number().positive(),
        estimatedDuration: z.number().positive()
      })
    })
  }),
  async (req, res) => {
    try {
      const { orderId, plannedRoute } = req.body;
      const agentId = req.body.agentId || req.user.userId;
      
      // Check if user can start tracking for this agent
      if (agentId !== req.user.userId && req.user.role !== 'admin' && req.user.role !== 'dispatcher') {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
      
      const routeTracking = await locationService.startRouteTracking(orderId, agentId, plannedRoute);
      
      res.status(201).json({
        success: true,
        message: 'Route tracking started',
        data: { routeTracking }
      });
    } catch (error) {
      console.error('Start route tracking error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to start route tracking'
      });
    }
  }
);

// Complete route tracking
router.post('/routes/:orderId/complete',
  requireRole(['admin', 'dispatcher', 'agent']),
  async (req, res) => {
    try {
      const { orderId } = req.params;
      
      const completedTracking = await locationService.completeRouteTracking(orderId);
      
      if (completedTracking) {
        res.json({
          success: true,
          message: 'Route tracking completed',
          data: { routeTracking: completedTracking }
        });
      } else {
        res.status(404).json({
          success: false,
          message: 'Route tracking not found'
        });
      }
    } catch (error) {
      console.error('Complete route tracking error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to complete route tracking'
      });
    }
  }
);

// Create geofence
router.post('/geofences',
  requireRole(['admin']),
  validateRequest({
    body: z.object({
      name: z.string().min(1),
      type: z.enum(['station', 'delivery_zone', 'restricted', 'high_priority']),
      centerLat: z.number().min(-90).max(90),
      centerLng: z.number().min(-180).max(180),
      radius: z.number().positive(),
      isActive: z.boolean().optional().default(true)
    })
  }),
  async (req, res) => {
    try {
      const geofenceData = req.body;
      
      const geofence = await locationService.createGeofence(geofenceData);
      
      res.status(201).json({
        success: true,
        message: 'Geofence created successfully',
        data: { geofence }
      });
    } catch (error) {
      console.error('Create geofence error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create geofence'
      });
    }
  }
);

// Get location analytics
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
      
      const analytics = await locationService.getLocationAnalytics(timeRange as any);
      
      res.json({
        success: true,
        data: { analytics }
      });
    } catch (error) {
      console.error('Location analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch location analytics'
      });
    }
  }
);

// Emergency location request
router.post('/emergency',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    body: z.object({
      userId: z.string(),
      reason: z.string().min(5)
    })
  }),
  async (req, res) => {
    try {
      const { userId, reason } = req.body;
      
      const location = await locationService.requestEmergencyLocation(userId, reason);
      
      if (location) {
        res.json({
          success: true,
          message: 'Emergency location retrieved',
          data: { location }
        });
      } else {
        res.status(404).json({
          success: false,
          message: 'User location not available'
        });
      }
    } catch (error) {
      console.error('Emergency location request error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to request emergency location'
      });
    }
  }
);

// Get location alerts
router.get('/alerts',
  validateRequest({
    query: z.object({
      userId: z.string().optional(),
      severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
      acknowledged: z.string().optional().transform(val => val === 'true'),
      limit: z.string().optional().transform(val => val ? parseInt(val) : 50)
    })
  }),
  async (req, res) => {
    try {
      const { userId, severity, acknowledged, limit } = req.query;
      
      // Check permissions - users can only see their own alerts
      const targetUserId = userId || (req.user.role === 'admin' ? undefined : req.user.userId);
      
      // Mock alerts data - in production this would come from the location service
      const alerts = [
        {
          id: 'alert_001',
          userId: targetUserId || 'agent_001',
          alertType: 'geofence_enter',
          message: 'Entered Downtown Station Area',
          location: { latitude: 40.7128, longitude: -74.0060 },
          timestamp: new Date().toISOString(),
          severity: 'low',
          acknowledged: false
        },
        {
          id: 'alert_002',
          userId: targetUserId || 'agent_002',
          alertType: 'speed_limit',
          message: 'Speed limit exceeded: 85 km/h',
          location: { latitude: 40.7549, longitude: -73.9840 },
          timestamp: new Date(Date.now() - 1800000).toISOString(),
          severity: 'medium',
          acknowledged: false
        }
      ].filter(alert => {
        if (targetUserId && alert.userId !== targetUserId) return false;
        if (severity && alert.severity !== severity) return false;
        if (acknowledged !== undefined && alert.acknowledged !== acknowledged) return false;
        return true;
      }).slice(0, limit);
      
      res.json({
        success: true,
        data: {
          alerts,
          totalCount: alerts.length,
          filters: { userId: targetUserId, severity, acknowledged }
        }
      });
    } catch (error) {
      console.error('Get location alerts error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch location alerts'
      });
    }
  }
);

// Acknowledge location alert
router.patch('/alerts/:alertId/acknowledge',
  async (req, res) => {
    try {
      const { alertId } = req.params;
      
      // Mock alert acknowledgment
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
  }
);

// Get live tracking data (for real-time updates)
router.get('/tracking/:orderId',
  async (req, res) => {
    try {
      const { orderId } = req.params;
      
      // Mock tracking data - in production this would come from active route tracking
      const trackingData = {
        orderId,
        agentId: 'agent_001',
        status: 'in_progress',
        currentLocation: {
          latitude: 40.7580,
          longitude: -73.9855,
          timestamp: new Date().toISOString(),
          speed: 45,
          bearing: 180
        },
        progress: {
          completionPercentage: 65,
          estimatedTimeRemaining: 18, // minutes
          distanceRemaining: 5.2 // km
        },
        route: {
          planned: [
            { lat: 40.7549, lng: -73.9840 },
            { lat: 40.7589, lng: -73.9851 },
            { lat: 40.7614, lng: -73.9776 }
          ],
          actual: [
            { lat: 40.7549, lng: -73.9840, timestamp: new Date(Date.now() - 1200000).toISOString() },
            { lat: 40.7580, lng: -73.9855, timestamp: new Date().toISOString() }
          ]
        },
        nextWaypoint: {
          lat: 40.7614,
          lng: -73.9776,
          estimatedArrival: new Date(Date.now() + 1080000).toISOString(),
          type: 'delivery'
        }
      };
      
      res.json({
        success: true,
        data: { tracking: trackingData }
      });
    } catch (error) {
      console.error('Get tracking data error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch tracking data'
      });
    }
  }
);

// Get geofences
router.get('/geofences',
  requireRole(['admin', 'dispatcher']),
  validateRequest({
    query: z.object({
      type: z.enum(['station', 'delivery_zone', 'restricted', 'high_priority']).optional(),
      isActive: z.string().optional().transform(val => val === 'true')
    })
  }),
  async (req, res) => {
    try {
      const { type, isActive } = req.query;
      
      // Mock geofences data - in production this would come from the location service
      const geofences = [
        {
          id: 'geo_001',
          name: 'Downtown Station Area',
          type: 'station',
          centerLat: 40.7128,
          centerLng: -74.0060,
          radius: 100,
          isActive: true,
          createdAt: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: 'geo_002',
          name: 'Uptown Delivery Zone',
          type: 'delivery_zone',
          centerLat: 40.7831,
          centerLng: -73.9712,
          radius: 3000,
          isActive: true,
          createdAt: new Date(Date.now() - 172800000).toISOString()
        },
        {
          id: 'geo_003',
          name: 'Restricted Area',
          type: 'restricted',
          centerLat: 40.7505,
          centerLng: -73.9934,
          radius: 500,
          isActive: false,
          createdAt: new Date(Date.now() - 259200000).toISOString()
        }
      ].filter(geo => {
        if (type && geo.type !== type) return false;
        if (isActive !== undefined && geo.isActive !== isActive) return false;
        return true;
      });
      
      res.json({
        success: true,
        data: {
          geofences,
          totalCount: geofences.length
        }
      });
    } catch (error) {
      console.error('Get geofences error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch geofences'
      });
    }
  }
);

export default router;