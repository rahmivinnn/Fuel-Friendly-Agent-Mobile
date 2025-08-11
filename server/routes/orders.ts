import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { authenticateToken, AuthenticatedRequest } from '../auth/middleware';
import { insertOrderSchema, insertOrderReviewSchema } from '@shared/schema';

const router = Router();

// POST /api/orders - Create new order
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validatedData = insertOrderSchema.parse({
      ...req.body,
      userId: req.userId
    });

    // Find available driver
    const station = await storage.getFuelStation(validatedData.stationId);
    if (!station) {
      return res.status(400).json({
        success: false,
        message: 'Invalid fuel station'
      });
    }

    const driver = await storage.findAvailableDriver(
      station.country,
      parseFloat(validatedData.deliveryLatitude),
      parseFloat(validatedData.deliveryLongitude)
    );

    const orderData = {
      ...validatedData,
      driverId: driver?.id,
      estimatedDeliveryTime: new Date(Date.now() + 45 * 60 * 1000), // 45 minutes
    };

    const order = await storage.createOrder(orderData);

    // Update order status if driver found
    if (driver) {
      await storage.updateOrderStatus(order.id, 'confirmed', driver.id);
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: { order, driver }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create order'
    });
  }
});

// GET /api/orders - Get user orders
router.get('/', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const orders = await storage.getUserOrders(req.userId!);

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

// GET /api/orders/:id - Get specific order
router.get('/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const order = await storage.getOrder(req.params.id);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns this order
    if (order.userId !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get additional data
    const station = await storage.getFuelStation(order.stationId);
    const driver = order.driverId ? await storage.getDriver(order.driverId) : null;

    res.json({
      success: true,
      data: { order, station, driver }
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order'
    });
  }
});

// PUT /api/orders/:id/status - Update order status
router.put('/:id/status', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status } = req.body;
    
    if (!status || typeof status !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }

    const order = await storage.getOrder(req.params.id);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns this order
    if (order.userId !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const updatedOrder = await storage.updateOrderStatus(req.params.id, status);

    res.json({
      success: true,
      message: 'Order status updated',
      data: { order: updatedOrder }
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status'
    });
  }
});

// POST /api/orders/:id/review - Add order review
router.post('/:id/review', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const order = await storage.getOrder(req.params.id);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns this order
    if (order.userId !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if order is completed
    if (order.status !== 'completed' && order.status !== 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Order must be completed to leave a review'
      });
    }

    const validatedData = insertOrderReviewSchema.parse({
      ...req.body,
      orderId: req.params.id,
      userId: req.userId,
      driverId: order.driverId,
      stationId: order.stationId
    });

    const review = await storage.createOrderReview(validatedData);

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: { review }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Create review error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit review'
    });
  }
});

// GET /api/orders/:id/reviews - Get order reviews
router.get('/:id/reviews', async (req: Request, res: Response) => {
  try {
    const reviews = await storage.getOrderReviews(req.params.id);

    res.json({
      success: true,
      data: { reviews }
    });
  } catch (error) {
    console.error('Get order reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reviews'
    });
  }
});

export default router;