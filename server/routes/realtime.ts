import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { wsManager } from '../websocket';

const router = Router();

// Real-time order updates endpoint
router.post('/order-status/:orderId', async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const { status, driverId, latitude, longitude, message } = req.body;

    const order = await storage.getOrder(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Update order status
    const updatedOrder = await storage.updateOrderStatus(orderId, status, driverId);
    
    if (!updatedOrder) {
      return res.status(400).json({
        success: false,
        message: 'Failed to update order status'
      });
    }

    // If driver location provided, update it
    if (driverId && latitude && longitude) {
      await storage.updateDriverLocation(driverId, parseFloat(latitude), parseFloat(longitude));
    }

    // Broadcast real-time update via WebSocket
    const updateData = {
      orderId,
      status,
      driverId,
      location: latitude && longitude ? { latitude: parseFloat(latitude), longitude: parseFloat(longitude) } : null,
      message,
      timestamp: new Date().toISOString()
    };

    // Broadcast real-time update via WebSocket (method exists in wsManager)
    if (wsManager && typeof wsManager.broadcast === 'function') {
      wsManager.broadcast({
        type: 'order_status_update',
        data: updateData
      });
    }

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: {
        order: updatedOrder,
        update: updateData
      }
    });
  } catch (error) {
    console.error('Real-time order update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status'
    });
  }
});

// Driver location tracking endpoint
router.post('/driver/location/:driverId', async (req: Request, res: Response) => {
  try {
    const { driverId } = req.params;
    const { latitude, longitude } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const driver = await storage.getDriver(driverId);
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    // Update driver location
    await storage.updateDriverLocation(driverId, parseFloat(latitude), parseFloat(longitude));

    // Broadcast location update to relevant orders
    const activeOrders = await storage.getDriverOrders(driverId, 'in_progress');
    
    for (const order of activeOrders) {
      // Broadcast location update to relevant orders
      if (wsManager && typeof wsManager.broadcast === 'function') {
        wsManager.broadcast({
          type: 'driver_location_update',
          data: {
            orderId: order.id,
            driverId,
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            timestamp: new Date().toISOString()
          }
        });
      }
    }

    res.json({
      success: true,
      message: 'Driver location updated successfully',
      data: {
        driverId,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        updatedOrders: activeOrders.length
      }
    });
  } catch (error) {
    console.error('Driver location update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update driver location'
    });
  }
});

// Bulk order status update for agent management
router.post('/bulk-update', async (req: Request, res: Response) => {
  try {
    const { updates } = req.body; // Array of {orderId, status, driverId}

    if (!Array.isArray(updates)) {
      return res.status(400).json({
        success: false,
        message: 'Updates must be an array'
      });
    }

    const results = [];
    
    for (const update of updates) {
      try {
        const { orderId, status, driverId } = update;
        const updatedOrder = await storage.updateOrderStatus(orderId, status, driverId);
        
        if (updatedOrder) {
          // Broadcast update via WebSocket
          if (wsManager && typeof wsManager.broadcast === 'function') {
            wsManager.broadcast({
              type: 'bulk_order_update',
              data: {
                orderId,
                status,
                driverId,
                timestamp: new Date().toISOString()
              }
            });
          }
          
          results.push({
            orderId,
            success: true,
            order: updatedOrder
          });
        } else {
          results.push({
            orderId,
            success: false,
            error: 'Order not found'
          });
        }
      } catch (error) {
        results.push({
          orderId: update.orderId,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    
    res.json({
      success: successCount > 0,
      message: `Updated ${successCount} of ${updates.length} orders`,
      data: {
        results,
        summary: {
          total: updates.length,
          successful: successCount,
          failed: updates.length - successCount
        }
      }
    });
  } catch (error) {
    console.error('Bulk update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process bulk updates'
    });
  }
});

export default router;