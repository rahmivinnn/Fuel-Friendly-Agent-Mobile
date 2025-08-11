import { Router } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Validation schemas
const createOrderSchema = z.object({
  fuelType: z.enum(['gasoline', 'diesel', 'premium']),
  quantity: z.number().min(5).max(100),
  deliveryAddress: z.string().min(10),
  deliveryLatitude: z.number(),
  deliveryLongitude: z.number(),
  scheduledTime: z.string(),
  specialInstructions: z.string().optional(),
  paymentMethod: z.enum(['credit_card', 'debit_card', 'cash', 'digital_wallet']),
  urgentDelivery: z.boolean().optional()
});

const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  phoneNumber: z.string().optional(),
  defaultAddress: z.string().optional(),
  preferredPaymentMethod: z.string().optional()
});

// Get customer profile
router.get('/profile', authenticateUser, async (req, res) => {
  try {
    const customer = await storage.findCustomerById(req.user.userId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    res.json({
      success: true,
      data: {
        customer: {
          id: customer.id,
          email: customer.email,
          fullName: customer.fullName,
          phoneNumber: customer.phoneNumber,
          defaultAddress: customer.defaultAddress,
          preferredPaymentMethod: customer.preferredPaymentMethod,
          totalOrders: customer.totalOrders,
          joinedAt: customer.joinedAt
        }
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile'
    });
  }
});

// Update customer profile
router.put('/profile', authenticateUser, async (req, res) => {
  try {
    const validatedData = updateProfileSchema.parse(req.body);
    
    const updatedCustomer = await storage.updateCustomer(req.user.userId, validatedData);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { customer: updatedCustomer }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(400).json({
      success: false,
      message: error instanceof z.ZodError ? 'Invalid input data' : 'Profile update failed'
    });
  }
});

// Create new fuel order
router.post('/orders', authenticateUser, async (req, res) => {
  try {
    const validatedData = createOrderSchema.parse(req.body);
    
    // Calculate pricing based on fuel type and quantity
    const pricing = await storage.calculateOrderPricing(validatedData.fuelType, validatedData.quantity);
    
    // Find nearest fuel station
    const nearestStation = await storage.findNearestStation(
      validatedData.deliveryLatitude,
      validatedData.deliveryLongitude
    );

    if (!nearestStation) {
      return res.status(400).json({
        success: false,
        message: 'No fuel stations available in your area'
      });
    }

    const order = await storage.createOrder({
      customerId: req.user.userId,
      stationId: nearestStation.id,
      ...validatedData,
      totalAmount: pricing.totalAmount,
      currency: pricing.currency,
      estimatedDeliveryTime: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour from now
      status: 'pending',
      paymentStatus: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Broadcast order to available agents
    await storage.broadcastOrderToAgents(order);

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        order: {
          id: order.id,
          fuelType: order.fuelType,
          quantity: order.quantity,
          totalAmount: order.totalAmount,
          currency: order.currency,
          deliveryAddress: order.deliveryAddress,
          scheduledTime: order.scheduledTime,
          estimatedDeliveryTime: order.estimatedDeliveryTime,
          status: order.status,
          station: nearestStation
        }
      }
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(400).json({
      success: false,
      message: error instanceof z.ZodError ? 'Invalid order data' : 'Failed to create order'
    });
  }
});

// Get customer orders
router.get('/orders', authenticateUser, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const orders = await storage.getCustomerOrders(req.user.userId, {
      status: status as string,
      page: parseInt(page as string),
      limit: parseInt(limit as string)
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

// Get specific order details
router.get('/orders/:orderId', authenticateUser, async (req, res) => {
  try {
    const { orderId } = req.params;
    
    const order = await storage.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Verify order belongs to customer
    if (order.customerId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { order }
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order'
    });
  }
});

// Cancel order
router.post('/orders/:orderId/cancel', authenticateUser, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = z.object({ reason: z.string().optional() }).parse(req.body);
    
    const order = await storage.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Verify order belongs to customer
    if (order.customerId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if order can be cancelled
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be cancelled at this stage'
      });
    }

    await storage.cancelOrder(orderId, reason || 'Cancelled by customer');

    res.json({
      success: true,
      message: 'Order cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(400).json({
      success: false,
      message: 'Failed to cancel order'
    });
  }
});

// Rate completed order
router.post('/orders/:orderId/rate', authenticateUser, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { rating, review } = z.object({
      rating: z.number().min(1).max(5),
      review: z.string().optional()
    }).parse(req.body);
    
    const order = await storage.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Verify order belongs to customer and is completed
    if (order.customerId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    if (order.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Can only rate completed orders'
      });
    }

    await storage.rateOrder(orderId, rating, review);

    res.json({
      success: true,
      message: 'Rating submitted successfully'
    });
  } catch (error) {
    console.error('Rate order error:', error);
    res.status(400).json({
      success: false,
      message: 'Failed to submit rating'
    });
  }
});

// Get nearby fuel stations
router.get('/stations/nearby', authenticateUser, async (req, res) => {
  try {
    const { latitude, longitude, radius = 10 } = req.query;
    
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const stations = await storage.getNearbyStations(
      parseFloat(latitude as string),
      parseFloat(longitude as string),
      parseFloat(radius as string)
    );

    res.json({
      success: true,
      data: { stations }
    });
  } catch (error) {
    console.error('Get nearby stations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch nearby stations'
    });
  }
});

// Get fuel pricing
router.get('/pricing', async (req, res) => {
  try {
    const { fuelType, quantity = 20 } = req.query;
    
    const pricing = await storage.getFuelPricing(fuelType as string, parseInt(quantity as string));

    res.json({
      success: true,
      data: { pricing }
    });
  } catch (error) {
    console.error('Get pricing error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pricing'
    });
  }
});

// Get order tracking information
router.get('/orders/:orderId/tracking', authenticateUser, async (req, res) => {
  try {
    const { orderId } = req.params;
    
    const tracking = await storage.getOrderTracking(orderId);
    if (!tracking) {
      return res.status(404).json({
        success: false,
        message: 'Tracking information not found'
      });
    }

    res.json({
      success: true,
      data: { tracking }
    });
  } catch (error) {
    console.error('Get tracking error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tracking information'
    });
  }
});

export default router;