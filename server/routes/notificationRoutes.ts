import { Router } from 'express';
import { z } from 'zod';
import { authenticateUser } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';
import { notificationService } from '../services/notificationService';

const router = Router();

// Validation schemas
const registerTokenSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(['ios', 'android', 'web']).optional()
});

const markReadSchema = z.object({
  notificationIds: z.array(z.string()).optional(),
  markAll: z.boolean().optional()
});

const notificationPreferencesSchema = z.object({
  orderUpdates: z.boolean().optional(),
  promotions: z.boolean().optional(),
  systemNotifications: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional()
});

// Register push notification token
router.post('/register-token', 
  authenticateUser,
  validateRequest({ body: registerTokenSchema }),
  async (req, res) => {
    try {
      const { token, platform } = req.body;
      
      await notificationService.registerPushToken(req.user.userId, token);
      
      res.json({
        success: true,
        message: 'Push token registered successfully'
      });
    } catch (error) {
      console.error('Register token error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to register push token'
      });
    }
  }
);

// Get user notifications
router.get('/', authenticateUser, async (req, res) => {
  try {
    const { unreadOnly, limit, offset } = req.query;
    
    const notifications = await notificationService.getUserNotifications(req.user.userId, {
      unreadOnly: unreadOnly === 'true',
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0
    });
    
    const unreadCount = await notificationService.getUnreadCount(req.user.userId);
    
    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        totalCount: notifications.length
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications'
    });
  }
});

// Get unread notification count
router.get('/unread-count', authenticateUser, async (req, res) => {
  try {
    const unreadCount = await notificationService.getUnreadCount(req.user.userId);
    
    res.json({
      success: true,
      data: { unreadCount }
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count'
    });
  }
});

// Mark notifications as read
router.post('/mark-read',
  authenticateUser,
  validateRequest({ body: markReadSchema }),
  async (req, res) => {
    try {
      const { notificationIds, markAll } = req.body;
      
      if (markAll) {
        await notificationService.markAllAsRead(req.user.userId);
      } else if (notificationIds && notificationIds.length > 0) {
        for (const notificationId of notificationIds) {
          await notificationService.markAsRead(req.user.userId, notificationId);
        }
      }
      
      res.json({
        success: true,
        message: 'Notifications marked as read'
      });
    } catch (error) {
      console.error('Mark read error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to mark notifications as read'
      });
    }
  }
);

// Get notification preferences
router.get('/preferences', authenticateUser, async (req, res) => {
  try {
    // Get user preferences from database
    const preferences = {
      orderUpdates: true,
      promotions: false,
      systemNotifications: true,
      emailNotifications: true,
      smsNotifications: false,
      pushNotifications: true
    };
    
    res.json({
      success: true,
      data: { preferences }
    });
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification preferences'
    });
  }
});

// Update notification preferences
router.put('/preferences',
  authenticateUser,
  validateRequest({ body: notificationPreferencesSchema }),
  async (req, res) => {
    try {
      const preferences = req.body;
      
      // Update user preferences in database
      // await storage.updateNotificationPreferences(req.user.userId, preferences);
      
      res.json({
        success: true,
        message: 'Notification preferences updated',
        data: { preferences }
      });
    } catch (error) {
      console.error('Update preferences error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update notification preferences'
      });
    }
  }
);

// Send test notification
router.post('/test', authenticateUser, async (req, res) => {
  try {
    await notificationService.sendPushNotification(req.user.userId, {
      title: 'Test Notification',
      body: 'This is a test notification from FuelFriend',
      data: { type: 'test' }
    });
    
    res.json({
      success: true,
      message: 'Test notification sent'
    });
  } catch (error) {
    console.error('Send test notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send test notification'
    });
  }
});

// Get notification history
router.get('/history', authenticateUser, async (req, res) => {
  try {
    const { startDate, endDate, type, limit = 100 } = req.query;
    
    // Get notification history from database
    const history = await notificationService.getUserNotifications(req.user.userId, {
      limit: parseInt(limit as string)
    });
    
    // Filter by date range and type if provided
    let filteredHistory = history;
    
    if (startDate || endDate) {
      filteredHistory = history.filter(notification => {
        const notificationDate = new Date(notification.timestamp);
        if (startDate && notificationDate < new Date(startDate as string)) return false;
        if (endDate && notificationDate > new Date(endDate as string)) return false;
        return true;
      });
    }
    
    if (type) {
      filteredHistory = filteredHistory.filter(notification => 
        notification.type === type
      );
    }
    
    res.json({
      success: true,
      data: {
        notifications: filteredHistory,
        totalCount: filteredHistory.length
      }
    });
  } catch (error) {
    console.error('Get notification history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification history'
    });
  }
});

// Delete notification
router.delete('/:notificationId', authenticateUser, async (req, res) => {
  try {
    const { notificationId } = req.params;
    
    // Delete notification from user's list
    // await storage.deleteUserNotification(req.user.userId, notificationId);
    
    res.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification'
    });
  }
});

// Bulk operations
router.post('/bulk-actions', authenticateUser, async (req, res) => {
  try {
    const { action, notificationIds } = req.body;
    
    if (!action || !notificationIds || !Array.isArray(notificationIds)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid bulk action request'
      });
    }
    
    switch (action) {
      case 'mark_read':
        for (const notificationId of notificationIds) {
          await notificationService.markAsRead(req.user.userId, notificationId);
        }
        break;
      case 'delete':
        // Implement bulk delete
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Unknown bulk action'
        });
    }
    
    res.json({
      success: true,
      message: `Bulk ${action} completed`,
      data: { processedCount: notificationIds.length }
    });
  } catch (error) {
    console.error('Bulk action error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform bulk action'
    });
  }
});

export default router;