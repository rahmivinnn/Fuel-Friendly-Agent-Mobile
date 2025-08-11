import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { wsManager } from "./websocket";
import authRoutes from "./auth/routes";
import fuelStationRoutes from "./routes/fuelStations";
import orderRoutes from "./routes/orders";
import driverRoutes from "./routes/drivers";
import settingsRoutes from "./routes/settings";
import paymentRoutes from "./routes/payments";
import agentRoutes from "./routes/agentRoutes";
import analyticsRoutes from "./routes/analytics";
import realtimeRoutes from "./routes/realtime";
import { authenticateToken } from "./auth/middleware";
import { requestSizeLimit } from "./middleware/security";
import { sanitizeInput } from "./middleware/validation";

export async function registerRoutes(app: Express): Promise<Server> {
  // Apply content-type validation only to API routes that need request bodies
  const apiBodyValidation = [
    requestSizeLimit("10mb"), // 10MB max
    sanitizeInput
  ];
  
  // Authentication routes (need body validation)
  app.use('/api/auth', apiBodyValidation, authRoutes);
  
  // Add direct order routes for tracking (no auth required for agent tracking)
  app.get('/api/orders/:orderId', async (req, res) => {
    try {
      const { orderId } = req.params;
      const order = await storage.getOrder(orderId);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      // Get station details
      const station = await storage.getFuelStation(order.stationId);

      const orderWithDetails = {
        id: order.id,
        customerName: "Cristopert Dastin",
        fuelType: order.fuelType,
        quantity: parseFloat(order.quantity),
        totalAmount: parseFloat(order.totalAmount),
        currency: order.currency,
        deliveryAddress: order.deliveryAddress,
        deliveryLatitude: parseFloat(order.deliveryLatitude),
        deliveryLongitude: parseFloat(order.deliveryLongitude),
        scheduledTime: order.scheduledDeliveryTime,
        scheduledDate: order.scheduledDeliveryDate,
        status: order.status,
        station: station ? {
          name: station.name,
          address: station.address,
          city: station.city
        } : null,
        specialInstructions: order.specialInstructions,
        paymentMethod: order.paymentMethod,
        estimatedDeliveryTime: order.estimatedDeliveryTime,
        createdAt: order.createdAt
      };

      res.json({
        success: true,
        data: orderWithDetails
      });
    } catch (error) {
      console.error('Error fetching order:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch order'
      });
    }
  });

  // API routes (need body validation for POST/PUT operations)
  app.use('/api/fuel-stations', apiBodyValidation, fuelStationRoutes);
  app.use('/api/drivers', apiBodyValidation, driverRoutes);
  app.use('/api/settings', apiBodyValidation, settingsRoutes);
  app.use('/api/payments', apiBodyValidation, paymentRoutes);
  app.use('/api/agent', apiBodyValidation, agentRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/realtime', apiBodyValidation, realtimeRoutes);
  
  // Protected order routes with authentication
  app.use('/api/orders', apiBodyValidation, orderRoutes);

  // Protected route examples
  app.get('/api/protected', authenticateToken, async (req: any, res) => {
    res.json({
      success: true,
      message: 'This is a protected route',
      user: req.user
    });
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      message: 'Server is running',
      timestamp: new Date().toISOString()
    });
  });

  // Mapbox config endpoint
  app.get('/api/config/mapbox', (req, res) => {
    const response = {
      success: true,
      data: {
        mapboxPublicKey: process.env.MAPBOX_PUBLIC_KEY || null
      }
    };
    
    res.setHeader('Content-Type', 'application/json');
    res.json(response);
  });

  // User profile routes (protected)
  app.get('/api/users/profile', authenticateToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      const { password, ...userProfile } = user;
      res.json({
        success: true,
        data: { user: userProfile }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  });

  const httpServer = createServer(app);
  
  // Initialize WebSocket server
  wsManager.init(httpServer);
  
  return httpServer;
}
