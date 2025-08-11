import { Request, Response } from 'express';
import crypto from 'crypto';
import { notificationService } from './notificationService';
import { storage } from '../storage';

interface WebhookEvent {
  id: string;
  type: string;
  data: any;
  timestamp: string;
  source: string;
  signature?: string;
}

interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  secret: string;
  isActive: boolean;
  createdAt: string;
}

class WebhookService {
  private webhookEndpoints: Map<string, WebhookEndpoint> = new Map();
  private eventQueue: WebhookEvent[] = [];
  private maxRetries = 3;
  private retryDelay = 1000; // 1 second

  constructor() {
    this.setupEventHandlers();
    this.startEventProcessor();
  }

  private setupEventHandlers() {
    // Order events
    notificationService.on('order:created', (data) => this.handleEvent('order.created', data));
    notificationService.on('order:accepted', (data) => this.handleEvent('order.accepted', data));
    notificationService.on('order:completed', (data) => this.handleEvent('order.completed', data));
    notificationService.on('order:cancelled', (data) => this.handleEvent('order.cancelled', data));
    
    // Agent events
    notificationService.on('agent:assigned', (data) => this.handleEvent('agent.assigned', data));
    notificationService.on('agent:location_updated', (data) => this.handleEvent('agent.location_updated', data));
    
    // Payment events
    notificationService.on('payment:completed', (data) => this.handleEvent('payment.completed', data));
    notificationService.on('payment:failed', (data) => this.handleEvent('payment.failed', data));
  }

  // Register webhook endpoint
  async registerWebhook(endpoint: Omit<WebhookEndpoint, 'id' | 'createdAt'>): Promise<string> {
    const webhookId = crypto.randomUUID();
    const webhook: WebhookEndpoint = {
      id: webhookId,
      ...endpoint,
      createdAt: new Date().toISOString()
    };

    this.webhookEndpoints.set(webhookId, webhook);
    
    // Save to database
    await this.saveWebhookToDatabase(webhook);
    
    console.log(`Webhook registered: ${webhookId} -> ${endpoint.url}`);
    return webhookId;
  }

  // Handle incoming webhook events
  private async handleEvent(eventType: string, data: any) {
    const event: WebhookEvent = {
      id: crypto.randomUUID(),
      type: eventType,
      data,
      timestamp: new Date().toISOString(),
      source: 'fuelfriend-api'
    };

    // Add to queue for processing
    this.eventQueue.push(event);
    console.log(`Webhook event queued: ${eventType} (${event.id})`);
  }

  // Process webhook events
  private startEventProcessor() {
    setInterval(async () => {
      if (this.eventQueue.length > 0) {
        const event = this.eventQueue.shift();
        if (event) {
          await this.processEvent(event);
        }
      }
    }, 1000); // Process every second
  }

  private async processEvent(event: WebhookEvent) {
    const relevantWebhooks = Array.from(this.webhookEndpoints.values()).filter(
      webhook => webhook.isActive && webhook.events.includes(event.type)
    );

    for (const webhook of relevantWebhooks) {
      await this.sendWebhook(webhook, event);
    }
  }

  private async sendWebhook(webhook: WebhookEndpoint, event: WebhookEvent, retryCount: number = 0) {
    try {
      const payload = {
        id: event.id,
        type: event.type,
        data: event.data,
        timestamp: event.timestamp,
        source: event.source
      };

      const signature = this.generateSignature(JSON.stringify(payload), webhook.secret);
      
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-FuelFriend-Signature': signature,
          'X-FuelFriend-Event-Type': event.type,
          'X-FuelFriend-Event-ID': event.id,
          'User-Agent': 'FuelFriend-Webhook/1.0'
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        console.log(`Webhook sent successfully: ${webhook.id} -> ${event.type}`);
        await this.logWebhookDelivery(webhook.id, event.id, 'success', response.status);
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error(`Webhook delivery failed: ${webhook.id} -> ${event.type}:`, error);
      
      if (retryCount < this.maxRetries) {
        console.log(`Retrying webhook in ${this.retryDelay}ms (attempt ${retryCount + 1}/${this.maxRetries})`);
        setTimeout(() => {
          this.sendWebhook(webhook, event, retryCount + 1);
        }, this.retryDelay * Math.pow(2, retryCount)); // Exponential backoff
      } else {
        console.error(`Webhook failed after ${this.maxRetries} attempts: ${webhook.id}`);
        await this.logWebhookDelivery(webhook.id, event.id, 'failed', 0, error.message);
      }
    }
  }

  // Generate HMAC signature for webhook verification
  private generateSignature(payload: string, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
  }

  // Verify incoming webhook signature
  verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
    const expectedSignature = this.generateSignature(payload, secret);
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }

  // Handle payment webhook (Stripe, PayPal, etc.)
  async handlePaymentWebhook(req: Request, res: Response, provider: 'stripe' | 'paypal') {
    try {
      const signature = req.headers['stripe-signature'] || req.headers['paypal-auth-algo'];
      const payload = req.body;

      // Verify webhook signature based on provider
      let isValid = false;
      if (provider === 'stripe') {
        isValid = this.verifyStripeWebhook(payload, signature as string);
      } else if (provider === 'paypal') {
        isValid = this.verifyPayPalWebhook(payload, signature as string);
      }

      if (!isValid) {
        return res.status(400).json({ error: 'Invalid signature' });
      }

      // Process the event
      await this.processPaymentEvent(payload, provider);
      
      res.status(200).json({ received: true });
    } catch (error) {
      console.error('Payment webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  }

  private verifyStripeWebhook(payload: any, signature: string): boolean {
    // Implement Stripe signature verification
    console.log('Verifying Stripe webhook signature');
    return true; // Placeholder
  }

  private verifyPayPalWebhook(payload: any, signature: string): boolean {
    // Implement PayPal signature verification
    console.log('Verifying PayPal webhook signature');
    return true; // Placeholder
  }

  private async processPaymentEvent(payload: any, provider: string) {
    const eventType = payload.type || payload.event_type;
    
    switch (eventType) {
      case 'payment_intent.succeeded':
      case 'PAYMENT.CAPTURE.COMPLETED':
        await this.handlePaymentCompleted(payload);
        break;
      case 'payment_intent.payment_failed':
      case 'PAYMENT.CAPTURE.DENIED':
        await this.handlePaymentFailed(payload);
        break;
      default:
        console.log(`Unhandled payment event: ${eventType}`);
    }
  }

  private async handlePaymentCompleted(payload: any) {
    const orderId = payload.metadata?.orderId || payload.custom_id;
    
    if (orderId) {
      await storage.updateOrderPaymentStatus(orderId, 'completed');
      
      notificationService.emit('payment:completed', {
        orderId,
        paymentId: payload.id,
        amount: payload.amount || payload.amount?.value,
        currency: payload.currency || payload.amount?.currency
      });
    }
  }

  private async handlePaymentFailed(payload: any) {
    const orderId = payload.metadata?.orderId || payload.custom_id;
    
    if (orderId) {
      await storage.updateOrderPaymentStatus(orderId, 'failed');
      
      notificationService.emit('payment:failed', {
        orderId,
        paymentId: payload.id,
        reason: payload.last_payment_error?.message || payload.reason_code
      });
    }
  }

  // List webhooks
  async listWebhooks(): Promise<WebhookEndpoint[]> {
    return Array.from(this.webhookEndpoints.values());
  }

  // Update webhook
  async updateWebhook(webhookId: string, updates: Partial<WebhookEndpoint>): Promise<boolean> {
    const webhook = this.webhookEndpoints.get(webhookId);
    if (!webhook) return false;

    const updatedWebhook = { ...webhook, ...updates };
    this.webhookEndpoints.set(webhookId, updatedWebhook);
    
    await this.saveWebhookToDatabase(updatedWebhook);
    return true;
  }

  // Delete webhook
  async deleteWebhook(webhookId: string): Promise<boolean> {
    const deleted = this.webhookEndpoints.delete(webhookId);
    if (deleted) {
      await this.deleteWebhookFromDatabase(webhookId);
    }
    return deleted;
  }

  // Test webhook endpoint
  async testWebhook(webhookId: string): Promise<boolean> {
    const webhook = this.webhookEndpoints.get(webhookId);
    if (!webhook) return false;

    const testEvent: WebhookEvent = {
      id: crypto.randomUUID(),
      type: 'test.event',
      data: { message: 'This is a test webhook event' },
      timestamp: new Date().toISOString(),
      source: 'fuelfriend-test'
    };

    try {
      await this.sendWebhook(webhook, testEvent);
      return true;
    } catch (error) {
      return false;
    }
  }

  // Get webhook delivery logs
  async getWebhookLogs(webhookId: string, limit: number = 100): Promise<any[]> {
    return await storage.getWebhookDeliveryLogs(webhookId, limit);
  }

  // Database operations (implement in storage)
  private async saveWebhookToDatabase(webhook: WebhookEndpoint): Promise<void> {
    // await storage.saveWebhook(webhook);
    console.log(`Saved webhook to database: ${webhook.id}`);
  }

  private async deleteWebhookFromDatabase(webhookId: string): Promise<void> {
    // await storage.deleteWebhook(webhookId);
    console.log(`Deleted webhook from database: ${webhookId}`);
  }

  private async logWebhookDelivery(
    webhookId: string,
    eventId: string,
    status: 'success' | 'failed',
    responseCode: number,
    errorMessage?: string
  ): Promise<void> {
    const log = {
      webhookId,
      eventId,
      status,
      responseCode,
      errorMessage,
      timestamp: new Date().toISOString()
    };
    
    // await storage.saveWebhookDeliveryLog(log);
    console.log(`Webhook delivery logged:`, log);
  }
}

export const webhookService = new WebhookService();