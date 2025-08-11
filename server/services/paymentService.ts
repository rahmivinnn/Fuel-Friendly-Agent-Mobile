import crypto from 'crypto';
import { notificationService } from './notificationService';
import { storage } from '../storage';

interface PaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'canceled';
  orderId: string;
  customerId: string;
  paymentMethod: string;
  createdAt: string;
  completedAt?: string;
  failureReason?: string;
  metadata?: any;
}

interface PaymentMethod {
  id: string;
  type: 'card' | 'bank_transfer' | 'digital_wallet' | 'cash';
  last4?: string;
  brand?: string;
  isDefault: boolean;
  userId: string;
  expiryMonth?: number;
  expiryYear?: number;
  holderName?: string;
}

interface RefundRequest {
  paymentId: string;
  amount?: number; // Partial refund if specified
  reason: string;
  requestedBy: string;
}

class PaymentService {
  private paymentIntents: Map<string, PaymentIntent> = new Map();
  private paymentMethods: Map<string, PaymentMethod> = new Map();
  private supportedCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'IDR', 'AED'];

  constructor() {
    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    // Order events that trigger payments
    notificationService.on('order:created', this.handleOrderCreated.bind(this));
    notificationService.on('order:cancelled', this.handleOrderCancelled.bind(this));
  }

  // Create payment intent
  async createPaymentIntent(data: {
    orderId: string;
    customerId: string;
    amount: number;
    currency: string;
    paymentMethod: string;
    metadata?: any;
  }): Promise<PaymentIntent> {
    const paymentIntent: PaymentIntent = {
      id: crypto.randomUUID(),
      amount: data.amount,
      currency: data.currency.toUpperCase(),
      status: 'pending',
      orderId: data.orderId,
      customerId: data.customerId,
      paymentMethod: data.paymentMethod,
      createdAt: new Date().toISOString(),
      metadata: data.metadata || {}
    };

    this.paymentIntents.set(paymentIntent.id, paymentIntent);
    
    // Save to database
    await this.savePaymentIntentToDatabase(paymentIntent);

    console.log(`Payment intent created: ${paymentIntent.id} for order ${data.orderId}`);
    return paymentIntent;
  }

  // Process payment
  async processPayment(paymentIntentId: string, paymentDetails: any): Promise<boolean> {
    const paymentIntent = this.paymentIntents.get(paymentIntentId);
    
    if (!paymentIntent) {
      throw new Error('Payment intent not found');
    }

    if (paymentIntent.status !== 'pending') {
      throw new Error('Payment intent already processed');
    }

    try {
      // Update status to processing
      paymentIntent.status = 'processing';
      await this.updatePaymentIntentInDatabase(paymentIntent);

      // Simulate payment processing
      const success = await this.simulatePaymentProcessing(paymentIntent, paymentDetails);

      if (success) {
        paymentIntent.status = 'succeeded';
        paymentIntent.completedAt = new Date().toISOString();
        
        // Update order payment status
        await storage.updateOrderPaymentStatus(paymentIntent.orderId, 'completed');
        
        // Emit payment success event
        notificationService.emit('payment:completed', {
          paymentId: paymentIntent.id,
          orderId: paymentIntent.orderId,
          amount: paymentIntent.amount,
          currency: paymentIntent.currency
        });

        console.log(`Payment completed: ${paymentIntent.id}`);
      } else {
        paymentIntent.status = 'failed';
        paymentIntent.failureReason = 'Payment processing failed';
        
        // Emit payment failure event
        notificationService.emit('payment:failed', {
          paymentId: paymentIntent.id,
          orderId: paymentIntent.orderId,
          reason: paymentIntent.failureReason
        });

        console.log(`Payment failed: ${paymentIntent.id}`);
      }

      await this.updatePaymentIntentInDatabase(paymentIntent);
      return success;
    } catch (error) {
      paymentIntent.status = 'failed';
      paymentIntent.failureReason = error.message;
      await this.updatePaymentIntentInDatabase(paymentIntent);
      
      console.error('Payment processing error:', error);
      return false;
    }
  }

  // Simulate payment processing (replace with real payment gateway)
  private async simulatePaymentProcessing(paymentIntent: PaymentIntent, paymentDetails: any): Promise<boolean> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simulate various payment scenarios
    const random = Math.random();
    
    // 90% success rate
    if (random < 0.9) {
      return true;
    }
    
    // 10% failure rate with different reasons
    const failures = [
      'Insufficient funds',
      'Invalid card number',
      'Card expired',
      'Payment declined by bank',
      'Network error'
    ];
    
    paymentIntent.failureReason = failures[Math.floor(Math.random() * failures.length)];
    return false;
  }

  // Add payment method
  async addPaymentMethod(userId: string, paymentMethodData: {
    type: 'card' | 'bank_transfer' | 'digital_wallet';
    cardNumber?: string;
    expiryMonth?: number;
    expiryYear?: number;
    holderName?: string;
    isDefault?: boolean;
  }): Promise<PaymentMethod> {
    const paymentMethod: PaymentMethod = {
      id: crypto.randomUUID(),
      type: paymentMethodData.type,
      userId,
      isDefault: paymentMethodData.isDefault || false,
      holderName: paymentMethodData.holderName
    };

    if (paymentMethodData.type === 'card') {
      // Mask card number for security
      paymentMethod.last4 = paymentMethodData.cardNumber?.slice(-4);
      paymentMethod.brand = this.detectCardBrand(paymentMethodData.cardNumber || '');
      paymentMethod.expiryMonth = paymentMethodData.expiryMonth;
      paymentMethod.expiryYear = paymentMethodData.expiryYear;
    }

    // If this is the first payment method or set as default, make it default
    const userMethods = await this.getUserPaymentMethods(userId);
    if (userMethods.length === 0 || paymentMethod.isDefault) {
      // Unset other default methods
      for (const method of userMethods) {
        if (method.isDefault) {
          method.isDefault = false;
          await this.updatePaymentMethodInDatabase(method);
        }
      }
      paymentMethod.isDefault = true;
    }

    this.paymentMethods.set(paymentMethod.id, paymentMethod);
    await this.savePaymentMethodToDatabase(paymentMethod);

    console.log(`Payment method added: ${paymentMethod.id} for user ${userId}`);
    return paymentMethod;
  }

  // Get user payment methods
  async getUserPaymentMethods(userId: string): Promise<PaymentMethod[]> {
    return Array.from(this.paymentMethods.values()).filter(
      method => method.userId === userId
    );
  }

  // Delete payment method
  async deletePaymentMethod(userId: string, paymentMethodId: string): Promise<boolean> {
    const paymentMethod = this.paymentMethods.get(paymentMethodId);
    
    if (!paymentMethod || paymentMethod.userId !== userId) {
      return false;
    }

    this.paymentMethods.delete(paymentMethodId);
    await this.deletePaymentMethodFromDatabase(paymentMethodId);

    // If this was the default method, set another as default
    if (paymentMethod.isDefault) {
      const userMethods = await this.getUserPaymentMethods(userId);
      if (userMethods.length > 0) {
        userMethods[0].isDefault = true;
        await this.updatePaymentMethodInDatabase(userMethods[0]);
      }
    }

    return true;
  }

  // Process refund
  async processRefund(refundRequest: RefundRequest): Promise<boolean> {
    const paymentIntent = this.paymentIntents.get(refundRequest.paymentId);
    
    if (!paymentIntent) {
      throw new Error('Payment not found');
    }

    if (paymentIntent.status !== 'succeeded') {
      throw new Error('Payment not eligible for refund');
    }

    const refundAmount = refundRequest.amount || paymentIntent.amount;
    
    if (refundAmount > paymentIntent.amount) {
      throw new Error('Refund amount exceeds payment amount');
    }

    try {
      // Create refund record
      const refund = {
        id: crypto.randomUUID(),
        paymentId: refundRequest.paymentId,
        amount: refundAmount,
        currency: paymentIntent.currency,
        reason: refundRequest.reason,
        requestedBy: refundRequest.requestedBy,
        status: 'processing',
        createdAt: new Date().toISOString()
      };

      // Simulate refund processing
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      refund.status = 'completed';
      
      // Update order status if full refund
      if (refundAmount === paymentIntent.amount) {
        await storage.updateOrderPaymentStatus(paymentIntent.orderId, 'refunded');
      }

      // Save refund to database
      await this.saveRefundToDatabase(refund);

      console.log(`Refund processed: ${refund.id} for payment ${refundRequest.paymentId}`);
      return true;
    } catch (error) {
      console.error('Refund processing error:', error);
      return false;
    }
  }

  // Get payment history
  async getPaymentHistory(userId: string, options: {
    page?: number;
    limit?: number;
    status?: string;
  } = {}): Promise<{ payments: PaymentIntent[]; total: number }> {
    const userPayments = Array.from(this.paymentIntents.values()).filter(
      payment => payment.customerId === userId
    );

    let filteredPayments = userPayments;
    
    if (options.status) {
      filteredPayments = userPayments.filter(payment => payment.status === options.status);
    }

    // Sort by creation date (newest first)
    filteredPayments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Pagination
    const page = options.page || 1;
    const limit = options.limit || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    return {
      payments: filteredPayments.slice(startIndex, endIndex),
      total: filteredPayments.length
    };
  }

  // Calculate fees
  calculateFees(amount: number, currency: string, paymentMethod: string): {
    processingFee: number;
    serviceFee: number;
    total: number;
  } {
    let processingFeeRate = 0.029; // 2.9% default
    let serviceFee = 0;

    // Different rates for different payment methods
    switch (paymentMethod) {
      case 'card':
        processingFeeRate = 0.029;
        break;
      case 'bank_transfer':
        processingFeeRate = 0.005;
        break;
      case 'digital_wallet':
        processingFeeRate = 0.025;
        break;
      case 'cash':
        processingFeeRate = 0;
        break;
    }

    // Service fee for small amounts
    if (amount < 1000) { // Less than $10 equivalent
      serviceFee = 50; // $0.50 equivalent
    }

    const processingFee = Math.round(amount * processingFeeRate);
    const total = processingFee + serviceFee;

    return { processingFee, serviceFee, total };
  }

  // Detect card brand
  private detectCardBrand(cardNumber: string): string {
    const cleanNumber = cardNumber.replace(/\s/g, '');
    
    if (cleanNumber.startsWith('4')) return 'Visa';
    if (cleanNumber.startsWith('5') || cleanNumber.startsWith('2')) return 'Mastercard';
    if (cleanNumber.startsWith('3')) return 'American Express';
    if (cleanNumber.startsWith('6')) return 'Discover';
    
    return 'Unknown';
  }

  // Validate currency
  isSupportedCurrency(currency: string): boolean {
    return this.supportedCurrencies.includes(currency.toUpperCase());
  }

  // Event handlers
  private async handleOrderCreated(orderData: any) {
    // Auto-create payment intent for new orders
    if (orderData.paymentMethod !== 'cash') {
      await this.createPaymentIntent({
        orderId: orderData.id,
        customerId: orderData.customerId,
        amount: Math.round(orderData.totalAmount * 100), // Convert to cents
        currency: orderData.currency,
        paymentMethod: orderData.paymentMethod,
        metadata: {
          fuelType: orderData.fuelType,
          quantity: orderData.quantity
        }
      });
    }
  }

  private async handleOrderCancelled(orderData: any) {
    // Find payment intent for this order
    const paymentIntent = Array.from(this.paymentIntents.values()).find(
      payment => payment.orderId === orderData.orderId
    );

    if (paymentIntent && paymentIntent.status === 'succeeded') {
      // Auto-refund for cancelled orders
      await this.processRefund({
        paymentId: paymentIntent.id,
        reason: 'Order cancelled',
        requestedBy: 'system'
      });
    }
  }

  // Database operations (implement in storage)
  private async savePaymentIntentToDatabase(paymentIntent: PaymentIntent): Promise<void> {
    // await storage.savePaymentIntent(paymentIntent);
    console.log(`Saved payment intent to database: ${paymentIntent.id}`);
  }

  private async updatePaymentIntentInDatabase(paymentIntent: PaymentIntent): Promise<void> {
    // await storage.updatePaymentIntent(paymentIntent);
    console.log(`Updated payment intent in database: ${paymentIntent.id}`);
  }

  private async savePaymentMethodToDatabase(paymentMethod: PaymentMethod): Promise<void> {
    // await storage.savePaymentMethod(paymentMethod);
    console.log(`Saved payment method to database: ${paymentMethod.id}`);
  }

  private async updatePaymentMethodInDatabase(paymentMethod: PaymentMethod): Promise<void> {
    // await storage.updatePaymentMethod(paymentMethod);
    console.log(`Updated payment method in database: ${paymentMethod.id}`);
  }

  private async deletePaymentMethodFromDatabase(paymentMethodId: string): Promise<void> {
    // await storage.deletePaymentMethod(paymentMethodId);
    console.log(`Deleted payment method from database: ${paymentMethodId}`);
  }

  private async saveRefundToDatabase(refund: any): Promise<void> {
    // await storage.saveRefund(refund);
    console.log(`Saved refund to database: ${refund.id}`);
  }
}

export const paymentService = new PaymentService();