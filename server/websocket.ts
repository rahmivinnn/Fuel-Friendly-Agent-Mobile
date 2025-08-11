import WebSocket, { WebSocketServer } from 'ws';
import { Server } from 'http';
import { storage } from './storage';

interface ConnectedAgent {
  id: string;
  ws: WebSocket;
  agentId?: string;
  lastPing: number;
}

class WebSocketManager {
  private wss: WebSocketServer | null = null;
  private connectedAgents: Map<string, ConnectedAgent> = new Map();
  private orderQueue: any[] = [];
  private currentOrderIndex = 0;
  private broadcastInterval: NodeJS.Timeout | null = null;

  init(server: Server) {
    this.wss = new WebSocketServer({ 
      server, 
      path: '/ws',
      verifyClient: (info: any) => {
        // Allow all connections for now
        return true;
      }
    });

    this.wss.on('connection', (ws, req) => {
      const connectionId = Date.now().toString() + Math.random().toString(36);
      console.log(`[WebSocket] Agent connected: ${connectionId}`);

      const agent: ConnectedAgent = {
        id: connectionId,
        ws,
        lastPing: Date.now()
      };

      this.connectedAgents.set(connectionId, agent);

      // Send welcome message
      this.sendToAgent(connectionId, {
        type: 'connected',
        data: { message: 'Connected to FuelFriend order system' }
      });

      // Handle incoming messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(connectionId, message);
        } catch (error) {
          console.error('[WebSocket] Failed to parse message:', error);
        }
      });

      // Handle disconnection
      ws.on('close', () => {
        console.log(`[WebSocket] Agent disconnected: ${connectionId}`);
        this.connectedAgents.delete(connectionId);
      });

      // Handle errors
      ws.on('error', (error) => {
        console.error(`[WebSocket] Error for agent ${connectionId}:`, error);
        this.connectedAgents.delete(connectionId);
      });

      // Send ping every 30 seconds
      const pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        } else {
          clearInterval(pingInterval);
        }
      }, 30000);
    });

    // Start broadcasting orders every 45 seconds
    this.startOrderBroadcast();

    console.log('[WebSocket] Server initialized on path /ws');
  }

  private handleMessage(connectionId: string, message: any) {
    const agent = this.connectedAgents.get(connectionId);
    if (!agent) return;

    switch (message.type) {
      case 'register_agent':
        agent.agentId = message.data.agentId;
        console.log(`[WebSocket] Agent registered: ${agent.agentId}`);
        break;

      case 'order_response':
        this.handleOrderResponse(connectionId, message.data);
        break;

      case 'ping':
        agent.lastPing = Date.now();
        this.sendToAgent(connectionId, { type: 'pong' });
        break;
    }
  }

  private async handleOrderResponse(connectionId: string, data: any) {
    const { orderId, action } = data;
    
    if (action === 'accept') {
      try {
        // Update order status in database
        const driverId = "04da6bf3-3082-41de-846e-0626fba2deb3"; // Ahmad Rizki
        await storage.updateOrderStatus(orderId, 'confirmed', driverId);
        
        console.log(`[WebSocket] Order ${orderId} accepted by agent`);
        
        // Send confirmation to agent
        this.sendToAgent(connectionId, {
          type: 'order_accepted',
          data: { orderId, message: 'Order accepted successfully' }
        });
      } catch (error) {
        console.error('[WebSocket] Failed to accept order:', error);
        this.sendToAgent(connectionId, {
          type: 'error',
          data: { message: 'Failed to accept order' }
        });
      }
    } else if (action === 'decline') {
      console.log(`[WebSocket] Order ${orderId} declined by agent`);
      this.sendToAgent(connectionId, {
        type: 'order_declined',
        data: { orderId, message: 'Order declined' }
      });
    }
  }

  private sendToAgent(connectionId: string, message: any) {
    const agent = this.connectedAgents.get(connectionId);
    if (agent && agent.ws.readyState === WebSocket.OPEN) {
      agent.ws.send(JSON.stringify(message));
    }
  }

  private broadcast(message: any) {
    this.connectedAgents.forEach((agent, connectionId) => {
      this.sendToAgent(connectionId, message);
    });
  }

  private async startOrderBroadcast() {
    // Clear any existing interval
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval);
    }

    // Load initial orders
    await this.loadOrders();

    // Broadcast new order every 45 seconds
    this.broadcastInterval = setInterval(async () => {
      if (this.connectedAgents.size > 0) {
        await this.broadcastNextOrder();
      }
    }, 45000); // 45 seconds

    console.log('[WebSocket] Order broadcast started (every 45 seconds)');
  }

  private async loadOrders() {
    try {
      // Import worldwide order service
      const { worldwideOrderService } = await import('./services/worldwideOrderService');
      
      // Generate worldwide orders with different currencies and locations
      const worldwideLocations = [
        { latitude: 40.7589, longitude: -73.9851, country: 'United States', currency: 'USD', city: 'New York' },
        { latitude: 51.5074, longitude: -0.1278, country: 'United Kingdom', currency: 'GBP', city: 'London' },
        { latitude: 35.6762, longitude: 139.6503, country: 'Japan', currency: 'JPY', city: 'Tokyo' },
        { latitude: 25.2048, longitude: 55.2708, country: 'United Arab Emirates', currency: 'AED', city: 'Dubai' },
        { latitude: -33.8688, longitude: 151.2093, country: 'Australia', currency: 'AUD', city: 'Sydney' },
        { latitude: 48.8566, longitude: 2.3522, country: 'France', currency: 'EUR', city: 'Paris' },
        { latitude: -6.2088, longitude: 106.8456, country: 'Indonesia', currency: 'IDR', city: 'Jakarta' },
        { latitude: 19.0760, longitude: 72.8777, country: 'India', currency: 'INR', city: 'Mumbai' },
        { latitude: 13.7563, longitude: 100.5018, country: 'Thailand', currency: 'THB', city: 'Bangkok' },
        { latitude: 1.3521, longitude: 103.8198, country: 'Singapore', currency: 'SGD', city: 'Singapore' },
      ];
      
      const orderIds = [
        "77777777-8888-9999-0000-111111111111",
        "88888888-9999-0000-1111-222222222222", 
        "99999999-0000-1111-2222-333333333333"
      ];
      
      // Generate worldwide orders with currency pricing
      const fuelPricing: Record<string, Record<string, number>> = {
        'USD': { gasoline: 1.15, diesel: 1.25, premium: 1.35 },
        'EUR': { gasoline: 1.65, diesel: 1.55, premium: 1.85 },
        'GBP': { gasoline: 1.45, diesel: 1.52, premium: 1.65 },
        'JPY': { gasoline: 165, diesel: 145, premium: 175 },
        'IDR': { gasoline: 10500, diesel: 10900, premium: 12000 },
        'AED': { gasoline: 2.85, diesel: 3.05, premium: 3.25 },
        'AUD': { gasoline: 1.85, diesel: 1.75, premium: 2.05 },
        'INR': { gasoline: 108, diesel: 98, premium: 118 },
        'THB': { gasoline: 38.50, diesel: 35.20, premium: 42.80 },
        'SGD': { gasoline: 2.85, diesel: 2.65, premium: 3.15 },
      };
      
      // Create detailed worldwide order queue
      this.orderQueue = await Promise.all(
        orderIds.map(async (orderId, index) => {
          const randomLocation = worldwideLocations[index % worldwideLocations.length];
          const worldwideOrderData = await worldwideOrderService.generateWorldwideOrder(randomLocation);
          const station = worldwideOrderService.getStationForRegion(randomLocation.currency);
          
          const pricing = fuelPricing[randomLocation.currency] || fuelPricing['USD'];
          const pricePerLiter = pricing[worldwideOrderData.fuelType as keyof typeof pricing];
          const totalAmount = Math.round(pricePerLiter * worldwideOrderData.quantity * 100) / 100;
          
          return {
            id: orderId,
            customerName: worldwideOrderData.customerName,
            fuelType: worldwideOrderData.fuelType,
            quantity: worldwideOrderData.quantity,
            totalAmount: totalAmount,
            currency: worldwideOrderData.currency,
            deliveryAddress: worldwideOrderData.deliveryAddress,
            scheduledTime: worldwideOrderData.scheduledTime,
            estimatedDeliveryTime: new Date(Date.now() + Math.random() * 8 * 60 * 60 * 1000).toISOString(),
            specialInstructions: worldwideOrderData.specialInstructions,
            station: station
          };
        })
      );

      console.log(`[WebSocket] Loaded ${this.orderQueue.length} worldwide orders for broadcasting`);
      console.log(`[WebSocket] Orders include currencies: ${this.orderQueue.map(o => o.currency).join(', ')}`);
    } catch (error) {
      console.error('[WebSocket] Failed to load worldwide orders:', error);
    }
  }

  private async broadcastNextOrder() {
    if (this.orderQueue.length === 0) {
      await this.loadOrders();
      return;
    }

    const order = this.orderQueue[this.currentOrderIndex];
    this.currentOrderIndex = (this.currentOrderIndex + 1) % this.orderQueue.length;

    console.log(`[WebSocket] Broadcasting order: ${order.id} to ${this.connectedAgents.size} agents`);

    this.broadcast({
      type: 'new_order',
      data: order
    });
  }

  getConnectedAgentsCount(): number {
    return this.connectedAgents.size;
  }

  stop() {
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval);
    }
    
    this.connectedAgents.forEach((agent) => {
      agent.ws.close();
    });
    
    this.connectedAgents.clear();
    
    if (this.wss) {
      this.wss.close();
    }
  }
}

export const wsManager = new WebSocketManager();