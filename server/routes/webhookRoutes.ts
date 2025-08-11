import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser, requireRole } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { webhookService } from '../services/webhookService';

const router = Router();

// Validation schemas
const registerWebhookSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).min(1),
  secret: z.string().min(8).optional()
});

const updateWebhookSchema = z.object({
  url: z.string().url().optional(),
  events: z.array(z.string()).optional(),
  isActive: z.boolean().optional()
});

// Register webhook endpoint
router.post('/register',
  authenticateUser,
  requireRole(['admin']),
  validateRequest({ body: registerWebhookSchema }),
  async (req, res) => {
    try {
      const { url, events, secret } = req.body;
      
      const webhookId = await webhookService.registerWebhook({
        url,
        events,
        secret: secret || Math.random().toString(36).substring(2, 15),
        isActive: true
      });
      
      res.status(201).json({
        success: true,
        message: 'Webhook registered successfully',
        data: {
          webhookId,
          url,
          events
        }
      });
    } catch (error) {
      console.error('Register webhook error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to register webhook'
      });
    }
  }
);

// List webhooks
router.get('/',
  authenticateUser,
  requireRole(['admin']),
  async (req, res) => {
    try {
      const webhooks = await webhookService.listWebhooks();
      
      res.json({
        success: true,
        data: {
          webhooks: webhooks.map(webhook => ({
            id: webhook.id,
            url: webhook.url,
            events: webhook.events,
            isActive: webhook.isActive,
            createdAt: webhook.createdAt
          }))
        }
      });
    } catch (error) {
      console.error('List webhooks error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch webhooks'
      });
    }
  }
);

// Update webhook
router.put('/:webhookId',
  authenticateUser,
  requireRole(['admin']),
  validateRequest({ body: updateWebhookSchema }),
  async (req, res) => {
    try {
      const { webhookId } = req.params;
      const updates = req.body;
      
      const updated = await webhookService.updateWebhook(webhookId, updates);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Webhook not found'
        });
      }
      
      res.json({
        success: true,
        message: 'Webhook updated successfully'
      });
    } catch (error) {
      console.error('Update webhook error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update webhook'
      });
    }
  }
);

// Delete webhook
router.delete('/:webhookId',
  authenticateUser,
  requireRole(['admin']),
  async (req, res) => {
    try {
      const { webhookId } = req.params;
      
      const deleted = await webhookService.deleteWebhook(webhookId);
      
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Webhook not found'
        });
      }
      
      res.json({
        success: true,
        message: 'Webhook deleted successfully'
      });
    } catch (error) {
      console.error('Delete webhook error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete webhook'
      });
    }
  }
);

// Test webhook
router.post('/:webhookId/test',
  authenticateUser,
  requireRole(['admin']),
  async (req, res) => {
    try {
      const { webhookId } = req.params;
      
      const success = await webhookService.testWebhook(webhookId);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          message: 'Webhook not found or test failed'
        });
      }
      
      res.json({
        success: true,
        message: 'Test webhook sent successfully'
      });
    } catch (error) {
      console.error('Test webhook error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to test webhook'
      });
    }
  }
);

// Get webhook delivery logs
router.get('/:webhookId/logs',
  authenticateUser,
  requireRole(['admin']),
  async (req, res) => {
    try {
      const { webhookId } = req.params;
      const { limit = 100 } = req.query;
      
      const logs = await webhookService.getWebhookLogs(webhookId, parseInt(limit as string));
      
      res.json({
        success: true,
        data: { logs }
      });
    } catch (error) {
      console.error('Get webhook logs error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch webhook logs'
      });
    }
  }
);

// Handle payment webhooks - Stripe
router.post('/stripe', async (req, res) => {
  await webhookService.handlePaymentWebhook(req, res, 'stripe');
});

// Handle payment webhooks - PayPal
router.post('/paypal', async (req, res) => {
  await webhookService.handlePaymentWebhook(req, res, 'paypal');
});

// Generic webhook endpoint for external services
router.post('/external/:service', async (req, res) => {
  try {
    const { service } = req.params;
    const payload = req.body;
    const signature = req.headers['x-signature'] as string;
    
    console.log(`Received webhook from ${service}:`, payload);
    
    // Process different external service webhooks
    switch (service.toLowerCase()) {
      case 'twilio':
        // Handle SMS delivery status
        if (payload.MessageStatus) {
          console.log(`SMS ${payload.MessageSid}: ${payload.MessageStatus}`);
        }
        break;
        
      case 'sendgrid':
        // Handle email delivery events
        if (Array.isArray(payload)) {
          payload.forEach((event: any) => {
            console.log(`Email event: ${event.event} for ${event.email}`);
          });
        }
        break;
        
      case 'googlecloud':
        // Handle Cloud Storage or other GCP events
        if (payload.message) {
          const data = JSON.parse(Buffer.from(payload.message.data, 'base64').toString());
          console.log('GCP event:', data);
        }
        break;
        
      default:
        console.log(`Unknown service webhook: ${service}`);
    }
    
    res.status(200).json({ received: true });
  } catch (error) {
    console.error('External webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Webhook verification endpoint
router.get('/verify/:webhookId', async (req, res) => {
  try {
    const { webhookId } = req.params;
    const { challenge } = req.query;
    
    // Simple webhook verification (like Facebook/Meta webhooks)
    if (challenge) {
      res.send(challenge);
    } else {
      res.json({
        success: true,
        webhookId,
        status: 'verified'
      });
    }
  } catch (error) {
    console.error('Webhook verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Webhook verification failed'
    });
  }
});

export default router;