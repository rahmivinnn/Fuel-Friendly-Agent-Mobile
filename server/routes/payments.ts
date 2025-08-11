import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { authenticateToken, AuthenticatedRequest } from '../auth/middleware';
import { insertPaymentMethodSchema } from '@shared/schema';

const router = Router();

// Stripe payment simulation (in real app, use actual Stripe SDK)
const simulatePaymentProcessing = async (amount: number, currency: string, paymentMethod: string) => {
  // Simulate payment processing delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Simulate 95% success rate
  const success = Math.random() > 0.05;
  
  return {
    success,
    paymentId: success ? `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}` : null,
    transactionId: success ? `txn_${Date.now()}` : null,
    status: success ? 'completed' : 'failed',
    currency,
    amount,
    processingFee: Math.round(amount * 0.029 * 100) / 100, // 2.9% processing fee
    message: success ? 'Payment processed successfully' : 'Payment processing failed'
  };
};

// Process order payment
router.post('/process/:orderId', async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const { paymentMethodId, savePaymentMethod = false } = req.body;

    const order = await storage.getOrder(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.paymentStatus === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Payment already completed for this order'
      });
    }

    // Process payment
    const paymentResult = await simulatePaymentProcessing(
      parseFloat(order.totalAmount),
      order.currency,
      paymentMethodId
    );

    if (paymentResult.success) {
      // Update order payment status
      await storage.updateOrderStatus(order.id, order.status, order.driverId || undefined);
      
      res.json({
        success: true,
        message: 'Payment processed successfully',
        data: {
          orderId: order.id,
          paymentId: paymentResult.paymentId,
          transactionId: paymentResult.transactionId,
          amount: paymentResult.amount,
          currency: paymentResult.currency,
          processingFee: paymentResult.processingFee,
          status: 'completed'
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: paymentResult.message,
        data: {
          orderId: order.id,
          status: 'failed'
        }
      });
    }
  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment processing failed'
    });
  }
});

// GET /api/payments/methods - Get user payment methods
router.get('/methods', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const paymentMethods = await storage.getUserPaymentMethods(req.userId!);

    res.json({
      success: true,
      data: { paymentMethods }
    });
  } catch (error) {
    console.error('Get payment methods error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment methods'
    });
  }
});

// POST /api/payments/methods - Add payment method
router.post('/methods', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const validatedData = insertPaymentMethodSchema.parse({
      ...req.body,
      userId: req.userId
    });

    // If this is set as default, update other methods
    if (validatedData.isDefault) {
      const existingMethods = await storage.getUserPaymentMethods(req.userId!);
      for (const method of existingMethods) {
        if (method.isDefault) {
          await storage.updatePaymentMethod(method.id, { isDefault: false });
        }
      }
    }

    const paymentMethod = await storage.createPaymentMethod(validatedData);

    res.status(201).json({
      success: true,
      message: 'Payment method added successfully',
      data: { paymentMethod }
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Add payment method error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add payment method'
    });
  }
});

// PUT /api/payments/methods/:id - Update payment method
router.put('/methods/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updates = req.body;
    
    // If setting as default, unset others
    if (updates.isDefault) {
      const existingMethods = await storage.getUserPaymentMethods(req.userId!);
      for (const method of existingMethods) {
        if (method.isDefault && method.id !== req.params.id) {
          await storage.updatePaymentMethod(method.id, { isDefault: false });
        }
      }
    }

    const paymentMethod = await storage.updatePaymentMethod(req.params.id, updates);
    
    if (!paymentMethod) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }

    res.json({
      success: true,
      message: 'Payment method updated successfully',
      data: { paymentMethod }
    });
  } catch (error) {
    console.error('Update payment method error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update payment method'
    });
  }
});

// DELETE /api/payments/methods/:id - Delete payment method
router.delete('/methods/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const success = await storage.deletePaymentMethod(req.params.id);
    
    if (!success) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }

    res.json({
      success: true,
      message: 'Payment method deleted successfully'
    });
  } catch (error) {
    console.error('Delete payment method error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete payment method'
    });
  }
});

// POST /api/payments/process - Process payment for order
router.post('/process', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { orderId, paymentMethodId, amount } = req.body;
    
    if (!orderId || !paymentMethodId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Order ID, payment method ID, and amount are required'
      });
    }

    // Get order and verify ownership
    const order = await storage.getOrder(orderId);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.userId !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // In a real app, you would integrate with payment processors like Stripe
    // For now, we'll simulate successful payment
    const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Update order payment status
    await storage.updateOrderStatus(orderId, 'confirmed');
    
    // Here you could also update the order with payment details
    // await storage.updateOrder(orderId, { paymentId, paymentStatus: 'completed' });

    res.json({
      success: true,
      message: 'Payment processed successfully',
      data: { paymentId }
    });
  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process payment'
    });
  }
});

export default router;