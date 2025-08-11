/**
 * Receipt Service for transaction management and receipt generation
 * Handles complete transaction lifecycle and receipt functionality
 */

import { ordersAPI } from '@/lib/api';
import { locationService, type LocationData } from './locationService';
import { stationService, type StationData, type AgentData } from './stationService';

interface ReceiptItem {
  id: string;
  name: string;
  type: 'fuel' | 'snack';
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  unit?: string;
}

interface ReceiptData {
  id: string;
  orderNumber: string;
  timestamp: Date;
  location: LocationData;
  station: StationData;
  agent: AgentData;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  taxRate: number;
  total: number;
  currency: string;
  currencySymbol: string;
  paymentMethod: string;
  deliveryAddress: string;
  estimatedDeliveryTime: string;
  mapRoute?: {
    userLatitude: number;
    userLongitude: number;
    agentLatitude: number;
    agentLongitude: number;
  };
}

interface TransactionData {
  stationData: StationData;
  agentData: AgentData;
  locationData: LocationData;
  fuelType: string;
  fuelQuantity: number;
  groceries: Array<{id: string; name: string; price: number; quantity: number}>;
  deliveryAddress: string;
  paymentMethod: string;
  scheduledDeliveryDate?: Date;
  scheduledDeliveryTime?: string;
}

class ReceiptService {
  private receipts: Map<string, ReceiptData> = new Map();

  /**
   * Process transaction and generate receipt
   */
  async processTransaction(transactionData: TransactionData): Promise<ReceiptData> {
    const { 
      stationData, 
      agentData, 
      locationData, 
      fuelType, 
      fuelQuantity, 
      groceries,
      deliveryAddress,
      paymentMethod,
      scheduledDeliveryDate,
      scheduledDeliveryTime 
    } = transactionData;

    // Calculate fuel price
    const fuelPricePerLiter = this.getFuelPrice(stationData.pricePerLiter, fuelType);
    const fuelTotalPrice = fuelPricePerLiter * fuelQuantity;

    // Prepare items
    const items: ReceiptItem[] = [
      {
        id: 'fuel',
        name: `${fuelType} Fuel`,
        type: 'fuel',
        quantity: fuelQuantity,
        unitPrice: fuelPricePerLiter,
        totalPrice: fuelTotalPrice,
        unit: 'L'
      }
    ];

    // Add groceries/snacks
    groceries.forEach(grocery => {
      if (grocery.quantity > 0) {
        items.push({
          id: grocery.id,
          name: grocery.name,
          type: 'snack',
          quantity: grocery.quantity,
          unitPrice: grocery.price,
          totalPrice: grocery.price * grocery.quantity
        });
      }
    });

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const taxRate = stationService.calculateLocalTax(1, locationData) - 1; // Get tax rate
    const tax = subtotal * taxRate;
    const total = subtotal + tax;

    // Create order in backend
    try {
      const orderResponse = await ordersAPI.create({
        stationId: stationData.id,
        fuelType,
        quantity: fuelQuantity,
        pricePerLiter: fuelPricePerLiter,
        totalAmount: total,
        currency: locationData.currency,
        deliveryAddress,
        deliveryLatitude: locationData.latitude,
        deliveryLongitude: locationData.longitude,
        scheduledDeliveryDate,
        scheduledDeliveryTime,
        paymentMethod,
        specialInstructions: `Agent: ${agentData.fullName} (${agentData.phone})`
      });

      if (orderResponse && typeof orderResponse === 'object' && 'data' in orderResponse) {
        const responseData = orderResponse as { success: boolean; data: { order: any } };
        if (responseData.success) {
          const orderId = responseData.data.order.id;
          
          // Generate receipt
          const receipt: ReceiptData = {
            id: orderId,
            orderNumber: `FF-${Date.now().toString().slice(-6)}`,
            timestamp: new Date(),
            location: locationData,
            station: stationData,
            agent: agentData,
            items,
            subtotal,
            tax,
            taxRate,
            total,
            currency: locationData.currency,
            currencySymbol: locationData.currencySymbol,
            paymentMethod,
            deliveryAddress,
            estimatedDeliveryTime: scheduledDeliveryTime || 'Within 30 minutes',
            mapRoute: agentData.currentLatitude && agentData.currentLongitude ? {
              userLatitude: locationData.latitude,
              userLongitude: locationData.longitude,
              agentLatitude: agentData.currentLatitude,
              agentLongitude: agentData.currentLongitude
            } : undefined
          };

          // Store receipt
          this.receipts.set(receipt.id, receipt);
          this.saveReceiptToStorage(receipt);

          return receipt;
        }
      }
      throw new Error('Failed to create order');
    } catch (error) {
      console.error('Transaction processing error:', error);
      throw new Error('Failed to process transaction: ' + (error as Error).message);
    }
  }

  /**
   * Get fuel price for specific fuel type
   */
  private getFuelPrice(pricePerLiter: Record<string, number>, fuelType: string): number {
    const normalizedType = fuelType.toLowerCase();
    return pricePerLiter[normalizedType] || 
           pricePerLiter['regular'] || 
           pricePerLiter['unleaded'] || 
           pricePerLiter['pertalite'] || 
           Object.values(pricePerLiter)[0] || 1.0;
  }

  /**
   * Get receipt by ID
   */
  getReceipt(receiptId: string): ReceiptData | null {
    return this.receipts.get(receiptId) || this.loadReceiptFromStorage(receiptId);
  }

  /**
   * Get all user receipts
   */
  getAllReceipts(): ReceiptData[] {
    // Load receipts from storage
    this.loadAllReceiptsFromStorage();
    return Array.from(this.receipts.values()).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Generate receipt summary for display
   */
  generateReceiptSummary(receipt: ReceiptData): {
    title: string;
    subtitle: string;
    items: string[];
    total: string;
    mapUrl?: string;
  } {
    const summary = {
      title: `Order ${receipt.orderNumber}`,
      subtitle: `${receipt.station.name} • ${receipt.agent.fullName}`,
      items: receipt.items.map(item => 
        item.unit 
          ? `${item.name} (${item.quantity}${item.unit})`
          : `${item.name} (${item.quantity}x)`
      ),
      total: `${receipt.currencySymbol}${receipt.total.toFixed(2)}`
    };

    // Generate map URL if route data available
    if (receipt.mapRoute) {
      const { userLatitude, userLongitude, agentLatitude, agentLongitude } = receipt.mapRoute;
      (summary as any).mapUrl = `https://www.google.com/maps/dir/${userLatitude},${userLongitude}/${agentLatitude},${agentLongitude}`;
    }

    return summary;
  }

  /**
   * Reorder from existing receipt
   */
  async reorder(receiptId: string): Promise<string> {
    const receipt = this.getReceipt(receiptId);
    if (!receipt) {
      throw new Error('Receipt not found');
    }

    try {
      // Get current location
      const currentLocation = locationService.getCurrentStoredLocation() || receipt.location;
      
      // Prepare transaction data for reorder
      const fuelItem = receipt.items.find(item => item.type === 'fuel');
      const snackItems = receipt.items.filter(item => item.type === 'snack');

      if (!fuelItem) {
        throw new Error('No fuel item found in original order');
      }

      const transactionData: TransactionData = {
        stationData: receipt.station,
        agentData: receipt.agent,
        locationData: currentLocation,
        fuelType: fuelItem.name.replace(' Fuel', ''),
        fuelQuantity: fuelItem.quantity,
        groceries: snackItems.map(item => ({
          id: item.id,
          name: item.name,
          price: item.unitPrice,
          quantity: item.quantity
        })),
        deliveryAddress: receipt.deliveryAddress,
        paymentMethod: receipt.paymentMethod,
      };

      // Process new transaction
      const newReceipt = await this.processTransaction(transactionData);
      return newReceipt.id;
    } catch (error) {
      console.error('Reorder error:', error);
      throw new Error('Failed to reorder: ' + (error as Error).message);
    }
  }

  /**
   * Generate printable/downloadable receipt
   */
  generatePrintableReceipt(receipt: ReceiptData): string {
    const formatPrice = (amount: number) => `${receipt.currencySymbol}${amount.toFixed(2)}`;
    
    return `
FUEL FRIEND RECEIPT
==================

Order #: ${receipt.orderNumber}
Date: ${receipt.timestamp.toLocaleDateString()}
Time: ${receipt.timestamp.toLocaleTimeString()}

STATION DETAILS
---------------
${receipt.station.name}
${receipt.station.address}
${receipt.station.city}, ${receipt.station.country}
Rating: ${receipt.station.rating.toFixed(1)}/5.0

AGENT DETAILS
-------------
Name: ${receipt.agent.fullName}
Phone: ${receipt.agent.phone}
Rating: ${receipt.agent.rating.toFixed(1)}/5.0

DELIVERY LOCATION
-----------------
${receipt.deliveryAddress}

ITEMS ORDERED
-------------
${receipt.items.map(item => 
  `${item.name}: ${item.quantity}${item.unit || 'x'} @ ${formatPrice(item.unitPrice)}${item.unit ? '/L' : ''} = ${formatPrice(item.totalPrice)}`
).join('\n')}

PAYMENT SUMMARY
---------------
Subtotal: ${formatPrice(receipt.subtotal)}
Tax (${(receipt.taxRate * 100).toFixed(1)}%): ${formatPrice(receipt.tax)}
Total: ${formatPrice(receipt.total)}

Payment Method: ${receipt.paymentMethod}
Currency: ${receipt.currency}

Estimated Delivery: ${receipt.estimatedDeliveryTime}

Thank you for using FuelFriend!
==============================
    `.trim();
  }

  /**
   * Save receipt to localStorage
   */
  private saveReceiptToStorage(receipt: ReceiptData): void {
    try {
      const storedReceipts = localStorage.getItem('fuelFriendReceipts');
      const receipts = storedReceipts ? JSON.parse(storedReceipts) : {};
      receipts[receipt.id] = {
        ...receipt,
        timestamp: receipt.timestamp.toISOString()
      };
      localStorage.setItem('fuelFriendReceipts', JSON.stringify(receipts));
    } catch (error) {
      console.error('Failed to save receipt to storage:', error);
    }
  }

  /**
   * Load receipt from localStorage
   */
  private loadReceiptFromStorage(receiptId: string): ReceiptData | null {
    try {
      const storedReceipts = localStorage.getItem('fuelFriendReceipts');
      if (!storedReceipts) return null;
      
      const receipts = JSON.parse(storedReceipts);
      const receiptData = receipts[receiptId];
      
      if (receiptData) {
        receiptData.timestamp = new Date(receiptData.timestamp);
        return receiptData;
      }
      
      return null;
    } catch (error) {
      console.error('Failed to load receipt from storage:', error);
      return null;
    }
  }

  /**
   * Load all receipts from localStorage
   */
  private loadAllReceiptsFromStorage(): void {
    try {
      const storedReceipts = localStorage.getItem('fuelFriendReceipts');
      if (!storedReceipts) return;
      
      const receipts = JSON.parse(storedReceipts);
      Object.entries(receipts).forEach(([id, receiptData]: [string, any]) => {
        receiptData.timestamp = new Date(receiptData.timestamp);
        this.receipts.set(id, receiptData);
      });
    } catch (error) {
      console.error('Failed to load receipts from storage:', error);
    }
  }
}

export const receiptService = new ReceiptService();
export type { ReceiptData, TransactionData, ReceiptItem };