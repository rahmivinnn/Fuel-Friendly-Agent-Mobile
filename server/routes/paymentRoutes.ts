import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { paymentService } from '../services/paymentService';

const router = Router();

// Validation schemas
const createPaymentIntentSchema = z.object({
  orderId: z.string().uuid(),
  amount: z.number().positive(),
  currency: z.string().length(3),
  paymentMethod: z.enum(['card', 'bank_transfer', 'digital_wallet', 'cash'])
});

const addPaymentMethodSchema = z.object({
  type: z.enum(['card', 'bank_transfer', 'digital_wallet']),
  cardNumber: z.string().optional(),
  expiryMonth: z.number().min(1).max(12).optional(),
  expiryYear: z.number().min(new Date().getFullYear()).optional(),
  holderName: z.string().optional(),
  isDefault: z.boolean().optional()
});

const processPaymentSchema = z.object({
  paymentIntentId: z.string().uuid(),
  paymentDetails: z.object({
    cardNumber: z.string().optional(),
    expiryMonth: z.number().optional(),
    expiryYear: z.number().optional(),
    cvv: z.string().optional(),
    holderName: z.string().optional()
  }).optional()
});

const refundSchema = z.object({
  paymentId: z.string().uuid(),
  amount: z.number().positive().optional(),
  reason: z.string().min(10)
});

// Create payment intent
router.post('/create-intent',
  authenticateUser,
  validateRequest({ body: createPaymentIntentSchema }),
  async (req, res) => {
    try {
      const { orderId, amount, currency, paymentMethod } = req.body;

      // Validate currency support
      if (!paymentService.isSupportedCurrency(currency)) {
        return res.status(400).json({
          success: false,
          message: `Currency ${currency} is not supported`
        });
      }

      const paymentIntent = await paymentService.createPaymentIntent({
        orderId,
        customerId: req.user.userId,
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        paymentMethod
      });

      // Calculate fees
      const fees = paymentService.calculateFees(amount * 100, currency, paymentMethod);

      res.status(201).json({
        success: true,
        data: {
          paymentIntent: {
            id: paymentIntent.id,
            amount: paymentIntent.amount,
            currency: paymentIntent.currency,
            status: paymentIntent.status,
            fees
          }
        }
      });
    } catch (error) {
      console.error('Create payment intent error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create payment intent'
      });
    }
  }
);

// Process payment
router.post('/process',
  authenticateUser,
  validateRequest({ body: processPaymentSchema }),
  async (req, res) => {
    try {
      const { paymentIntentId, paymentDetails } = req.body;

      const success = await paymentService.processPayment(paymentIntentId, paymentDetails);

      if (success) {
        res.json({
          success: true,
          message: 'Payment processed successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Payment processing failed'
        });
      }
    } catch (error) {
      console.error('Process payment error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Payment processing failed'
      });
    }
  }
);

// Add payment method
router.post('/methods',
  authenticateUser,
  validateRequest({ body: addPaymentMethodSchema }),
  async (req, res) => {
    try {
      const paymentMethodData = req.body;

      const paymentMethod = await paymentService.addPaymentMethod(req.user.userId, paymentMethodData);

      res.status(201).json({
        success: true,
        message: 'Payment method added successfully',
        data: {
          paymentMethod: {
            id: paymentMethod.id,
            type: paymentMethod.type,
            last4: paymentMethod.last4,
            brand: paymentMethod.brand,
            isDefault: paymentMethod.isDefault,
            holderName: paymentMethod.holderName
          }
        }
      });
    } catch (error) {
      console.error('Add payment method error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add payment method'
      });
    }
  }
);

// Get user payment methods
router.get('/methods', authenticateUser, async (req, res) => {
  try {
    const paymentMethods = await paymentService.getUserPaymentMethods(req.user.userId);

    res.json({
      success: true,
      data: {
        paymentMethods: paymentMethods.map(method => ({
          id: method.id,
          type: method.type,
          last4: method.last4,
          brand: method.brand,
          isDefault: method.isDefault,
          holderName: method.holderName,
          expiryMonth: method.expiryMonth,
          expiryYear: method.expiryYear
        }))
      }
    });
  } catch (error) {
    console.error('Get payment methods error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment methods'
    });
  }
});

// Delete payment method
router.delete('/methods/:methodId', authenticateUser, async (req, res) => {
  try {
    const { methodId } = req.params;

    const success = await paymentService.deletePaymentMethod(req.user.userId, methodId);

    if (success) {
      res.json({
        success: true,
        message: 'Payment method deleted successfully'
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }
  } catch (error) {
    console.error('Delete payment method error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete payment method'
    });
  }
});

// Get payment history
router.get('/history', authenticateUser, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    const result = await paymentService.getPaymentHistory(req.user.userId, {
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      status: status as string
    });

    res.json({
      success: true,
      data: {
        payments: result.payments.map(payment => ({
          id: payment.id,
          amount: payment.amount / 100, // Convert back from cents
          currency: payment.currency,
          status: payment.status,
          orderId: payment.orderId,
          paymentMethod: payment.paymentMethod,
          createdAt: payment.createdAt,
          completedAt: payment.completedAt,
          failureReason: payment.failureReason
        })),
        pagination: {
          currentPage: parseInt(page as string),
          totalPages: Math.ceil(result.total / parseInt(limit as string)),
          totalPayments: result.total,
          hasNext: parseInt(page as string) * parseInt(limit as string) < result.total,
          hasPrev: parseInt(page as string) > 1
        }
      }
    });
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment history'
    });
  }
});

// Request refund
router.post('/refund',
  authenticateUser,
  validateRequest({ body: refundSchema }),
  async (req, res) => {
    try {
      const { paymentId, amount, reason } = req.body;

      const success = await paymentService.processRefund({
        paymentId,
        amount: amount ? Math.round(amount * 100) : undefined, // Convert to cents
        reason,
        requestedBy: req.user.userId
      });

      if (success) {
        res.json({
          success: true,
          message: 'Refund request processed successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Refund request failed'
        });
      }
    } catch (error) {
      console.error('Refund request error:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Refund request failed'
      });
    }
  }
);

// Calculate fees
router.post('/calculate-fees', async (req, res) => {
  try {
    const { amount, currency, paymentMethod } = req.body;

    if (!amount || !currency || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Amount, currency, and payment method are required'
      });
    }

    const fees = paymentService.calculateFees(
      Math.round(amount * 100), // Convert to cents
      currency,
      paymentMethod
    );

    res.json({
      success: true,
      data: {
        fees: {
          processingFee: fees.processingFee / 100, // Convert back to dollars
          serviceFee: fees.serviceFee / 100,
          totalFees: fees.total / 100,
          totalAmount: (Math.round(amount * 100) + fees.total) / 100
        }
      }
    });
  } catch (error) {
    console.error('Calculate fees error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate fees'
    });
  }
});

// Get supported currencies
router.get('/currencies', async (req, res) => {
  try {
    const currencies = [
      { code: 'USD', name: 'US Dollar', symbol: '$' },
      { code: 'EUR', name: 'Euro', symbol: '€' },
      { code: 'GBP', name: 'British Pound', symbol: '£' },
      { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
      { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp' },
      { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' }
    ];

    res.json({
      success: true,
      data: { currencies }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch currencies'
    });
  }
});

// Payment status check
router.get('/status/:paymentIntentId', authenticateUser, async (req, res) => {
  try {
    const { paymentIntentId } = req.params;
    
    // Get payment status from service
    // const paymentIntent = await paymentService.getPaymentIntent(paymentIntentId);
    
    // For now, return a mock status
    res.json({
      success: true,
      data: {
        status: 'succeeded',
        amount: 5000, // cents
        currency: 'USD',
        completedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Payment status check error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check payment status'
    });
  }
});

export default router;