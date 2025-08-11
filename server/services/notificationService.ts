import { EventEmitter } from 'events';

interface NotificationData {
  id: string;
  type: 'order_created' | 'order_accepted' | 'order_completed' | 'order_cancelled' | 'agent_assigned' | 'delivery_started' | 'delivery_delayed';
  title: string;
  message: string;
  userId: string;
  data?: any;
  timestamp: string;
  read: boolean;
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

interface PushNotificationPayload {
  title: string;
  body: string;
  data?: any;
  badge?: number;
  sound?: string;
  icon?: string;
}

class NotificationService extends EventEmitter {
  private notifications: Map<string, NotificationData[]> = new Map();
  private pushTokens: Map<string, string> = new Map();

  constructor() {
    super();
    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    // Order events
    this.on('order:created', this.handleOrderCreated.bind(this));
    this.on('order:accepted', this.handleOrderAccepted.bind(this));
    this.on('order:completed', this.handleOrderCompleted.bind(this));
    this.on('order:cancelled', this.handleOrderCancelled.bind(this));
    this.on('agent:assigned', this.handleAgentAssigned.bind(this));
    this.on('delivery:started', this.handleDeliveryStarted.bind(this));
    this.on('delivery:delayed', this.handleDeliveryDelayed.bind(this));
  }

  // Store notification for user
  async storeNotification(notification: NotificationData): Promise<void> {
    const userNotifications = this.notifications.get(notification.userId) || [];
    userNotifications.unshift(notification);
    
    // Keep only last 100 notifications per user
    if (userNotifications.length > 100) {
      userNotifications.splice(100);
    }
    
    this.notifications.set(notification.userId, userNotifications);
  }

  // Send push notification
  async sendPushNotification(userId: string, payload: PushNotificationPayload): Promise<void> {
    const pushToken = this.pushTokens.get(userId);
    
    if (!pushToken) {
      console.log(`No push token found for user ${userId}`);
      return;
    }

    try {
      // In real implementation, integrate with FCM, APNs, or other push service
      console.log(`Push notification sent to ${userId}:`, payload);
      
      // Simulate push notification sending
      await this.simulatePushSend(pushToken, payload);
    } catch (error) {
      console.error('Failed to send push notification:', error);
    }
  }

  private async simulatePushSend(token: string, payload: PushNotificationPayload): Promise<void> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 100));
    console.log(`Push sent to token ${token.substring(0, 10)}...`);
  }

  // Register push token for user
  async registerPushToken(userId: string, token: string): Promise<void> {
    this.pushTokens.set(userId, token);
    console.log(`Push token registered for user ${userId}`);
  }

  // Get user notifications
  async getUserNotifications(userId: string, options: {
    unreadOnly?: boolean;
    limit?: number;
    offset?: number;
  } = {}): Promise<NotificationData[]> {
    const { unreadOnly = false, limit = 50, offset = 0 } = options;
    
    let notifications = this.notifications.get(userId) || [];
    
    if (unreadOnly) {
      notifications = notifications.filter(n => !n.read);
    }
    
    return notifications.slice(offset, offset + limit);
  }

  // Mark notification as read
  async markAsRead(userId: string, notificationId: string): Promise<void> {
    const notifications = this.notifications.get(userId) || [];
    const notification = notifications.find(n => n.id === notificationId);
    
    if (notification) {
      notification.read = true;
    }
  }

  // Mark all notifications as read
  async markAllAsRead(userId: string): Promise<void> {
    const notifications = this.notifications.get(userId) || [];
    notifications.forEach(n => n.read = true);
  }

  // Get unread count
  async getUnreadCount(userId: string): Promise<number> {
    const notifications = this.notifications.get(userId) || [];
    return notifications.filter(n => !n.read).length;
  }

  // Event handlers
  private async handleOrderCreated(data: any) {
    const notification: NotificationData = {
      id: `order_created_${data.orderId}_${Date.now()}`,
      type: 'order_created',
      title: 'Order Confirmed',
      message: `Your fuel order #${data.orderId.substring(0, 8)} has been created and is being processed.`,
      userId: data.customerId,
      data: { orderId: data.orderId },
      timestamp: new Date().toISOString(),
      read: false,
      priority: 'medium'
    };

    await this.storeNotification(notification);
    await this.sendPushNotification(data.customerId, {
      title: notification.title,
      body: notification.message,
      data: notification.data
    });
  }

  private async handleOrderAccepted(data: any) {
    const notification: NotificationData = {
      id: `order_accepted_${data.orderId}_${Date.now()}`,
      type: 'order_accepted',
      title: 'Agent Assigned',
      message: `Agent ${data.agentName} has accepted your order and is preparing for delivery.`,
      userId: data.customerId,
      data: { orderId: data.orderId, agentId: data.agentId },
      timestamp: new Date().toISOString(),
      read: false,
      priority: 'high'
    };

    await this.storeNotification(notification);
    await this.sendPushNotification(data.customerId, {
      title: notification.title,
      body: notification.message,
      data: notification.data
    });
  }

  private async handleOrderCompleted(data: any) {
    const notification: NotificationData = {
      id: `order_completed_${data.orderId}_${Date.now()}`,
      type: 'order_completed',
      title: 'Delivery Complete',
      message: `Your fuel delivery has been completed. Thank you for using FuelFriend!`,
      userId: data.customerId,
      data: { orderId: data.orderId },
      timestamp: new Date().toISOString(),
      read: false,
      priority: 'high'
    };

    await this.storeNotification(notification);
    await this.sendPushNotification(data.customerId, {
      title: notification.title,
      body: notification.message,
      data: notification.data
    });
  }

  private async handleOrderCancelled(data: any) {
    const notification: NotificationData = {
      id: `order_cancelled_${data.orderId}_${Date.now()}`,
      type: 'order_cancelled',
      title: 'Order Cancelled',
      message: `Your order #${data.orderId.substring(0, 8)} has been cancelled. ${data.reason || ''}`,
      userId: data.customerId,
      data: { orderId: data.orderId, reason: data.reason },
      timestamp: new Date().toISOString(),
      read: false,
      priority: 'medium'
    };

    await this.storeNotification(notification);
    await this.sendPushNotification(data.customerId, {
      title: notification.title,
      body: notification.message,
      data: notification.data
    });
  }

  private async handleAgentAssigned(data: any) {
    // Notify agent about new assignment
    const agentNotification: NotificationData = {
      id: `agent_assigned_${data.orderId}_${Date.now()}`,
      type: 'agent_assigned',
      title: 'New Order Assignment',
      message: `You have been assigned to deliver ${data.fuelType} to ${data.customerName}.`,
      userId: data.agentId,
      data: { orderId: data.orderId },
      timestamp: new Date().toISOString(),
      read: false,
      priority: 'high'
    };

    await this.storeNotification(agentNotification);
    await this.sendPushNotification(data.agentId, {
      title: agentNotification.title,
      body: agentNotification.message,
      data: agentNotification.data
    });
  }

  private async handleDeliveryStarted(data: any) {
    const notification: NotificationData = {
      id: `delivery_started_${data.orderId}_${Date.now()}`,
      type: 'delivery_started',
      title: 'Delivery En Route',
      message: `Your agent is on the way! Expected arrival: ${data.estimatedArrival}`,
      userId: data.customerId,
      data: { orderId: data.orderId, agentLocation: data.agentLocation },
      timestamp: new Date().toISOString(),
      read: false,
      priority: 'high'
    };

    await this.storeNotification(notification);
    await this.sendPushNotification(data.customerId, {
      title: notification.title,
      body: notification.message,
      data: notification.data
    });
  }

  private async handleDeliveryDelayed(data: any) {
    const notification: NotificationData = {
      id: `delivery_delayed_${data.orderId}_${Date.now()}`,
      type: 'delivery_delayed',
      title: 'Delivery Delayed',
      message: `Your delivery is running late. New estimated arrival: ${data.newEstimatedArrival}`,
      userId: data.customerId,
      data: { orderId: data.orderId, reason: data.reason },
      timestamp: new Date().toISOString(),
      read: false,
      priority: 'urgent'
    };

    await this.storeNotification(notification);
    await this.sendPushNotification(data.customerId, {
      title: notification.title,
      body: notification.message,
      data: notification.data,
      sound: 'urgent.wav'
    });
  }

  // Bulk operations
  async sendBulkNotification(userIds: string[], payload: PushNotificationPayload): Promise<void> {
    const promises = userIds.map(userId => this.sendPushNotification(userId, payload));
    await Promise.allSettled(promises);
  }

  // Clean up old notifications
  async cleanupOldNotifications(olderThanDays: number = 30): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    for (const [userId, notifications] of this.notifications.entries()) {
      const filtered = notifications.filter(n => 
        new Date(n.timestamp) > cutoffDate
      );
      this.notifications.set(userId, filtered);
    }
  }
}

export const notificationService = new NotificationService();