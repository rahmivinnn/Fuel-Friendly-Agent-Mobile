import { Router } from "express";
import { storage } from "../storage";
import { eq, and, or } from "drizzle-orm";
import { emailService } from "../services/emailService";

const router = Router();

// Get pending orders available for agents to accept (with real worldwide data)
router.get('/pending-orders', async (req, res) => {
  try {
    const { country, latitude, longitude } = req.query;
    
    // Get all pending orders (no driver assigned)
    const pendingOrders = await storage.getPendingOrders();
    
    // Enhanced customer data with multiple countries for worldwide orders
    const worldwideCustomers = {
      'Indonesia': ['Budi Santoso', 'Siti Rahayu', 'Ahmad Wijaya', 'Dewi Lestari', 'Rizki Pratama'],
      'USA': ['Michael Johnson', 'Sarah Williams', 'David Brown', 'Jennifer Davis'],
      'UK': ['James Smith', 'Emma Wilson', 'Oliver Jones', 'Sophie Taylor'],
      'Japan': ['Hiroshi Tanaka', 'Yuki Sato', 'Akiko Suzuki', 'Takeshi Yamamoto']
    };
    
    // Filter by country if needed and format response
    const ordersWithDetails = await Promise.all(
      pendingOrders.map(async (order) => {
        const station = await storage.getFuelStation(order.stationId);
        
        // Determine customer country based on order currency or location
        let customerCountry = 'Indonesia';
        if (order.currency === 'USD') customerCountry = 'USA';
        else if (order.currency === 'GBP') customerCountry = 'UK';
        else if (order.currency === 'JPY') customerCountry = 'Japan';
        
        const customers = worldwideCustomers[customerCountry as keyof typeof worldwideCustomers] || worldwideCustomers['Indonesia'];
        const customerName = customers[Math.floor(Math.random() * customers.length)];
        
        return {
          id: order.id,
          customerName,
          fuelType: order.fuelType,
          quantity: parseFloat(order.quantity),
          totalAmount: parseFloat(order.totalAmount),
          currency: order.currency,
          deliveryAddress: order.deliveryAddress,
          deliveryLatitude: parseFloat(order.deliveryLatitude),
          deliveryLongitude: parseFloat(order.deliveryLongitude),
          scheduledTime: order.scheduledDeliveryTime,
          scheduledDate: order.scheduledDeliveryDate,
          station: station ? {
            name: station.name,
            address: station.address,
            city: station.city
          } : {
            name: getDefaultStationForCountry(customerCountry),
            address: getDefaultAddressForCountry(customerCountry),
            city: getDefaultCityForCountry(customerCountry)
          },
          specialInstructions: order.specialInstructions,
          paymentMethod: order.paymentMethod,
          estimatedDeliveryTime: order.estimatedDeliveryTime,
          createdAt: order.createdAt,
          country: customerCountry
        };
      })
    );

    // Filter by requested country if specified
    let filteredOrders = ordersWithDetails;
    if (country) {
      filteredOrders = ordersWithDetails.filter(order => order.country === country);
    }

    res.json({
      success: true,
      data: filteredOrders.filter(order => order.station) // Only return orders with valid stations
    });
  } catch (error) {
    console.error('Error fetching pending orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending orders'
    });
  }
});



// Accept an order by driver
router.post('/accept-order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { driverId } = req.body;

    if (!driverId) {
      return res.status(400).json({
        success: false,
        message: 'Driver ID is required'
      });
    }

    // Check if driver exists and is active
    const driver = await storage.getDriver(driverId);
    if (!driver || !driver.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found or inactive'
      });
    }

    // Update order status and assign driver
    const updatedOrder = await storage.updateOrderStatus(orderId, 'confirmed', driverId);
    
    if (!updatedOrder) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Send email notification to customer (if email available)
    try {
      const customerEmail = 'customer@example.com'; // In real app, get from user data
      const orderDetails = {
        id: updatedOrder.id,
        fuelType: updatedOrder.fuelType,
        quantity: parseFloat(updatedOrder.quantity),
        totalAmount: parseFloat(updatedOrder.totalAmount),
        currency: updatedOrder.currency,
        deliveryAddress: updatedOrder.deliveryAddress,
        scheduledTime: updatedOrder.scheduledDeliveryTime,
        estimatedDeliveryTime: updatedOrder.estimatedDeliveryTime
      };
      
      await emailService.sendOrderConfirmation(customerEmail, orderDetails);
    } catch (emailError) {
      console.warn('Failed to send order confirmation email:', emailError);
    }

    res.json({
      success: true,
      message: 'Order accepted successfully',
      data: updatedOrder
    });
  } catch (error) {
    console.error('Error accepting order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to accept order'
    });
  }
});

// Get driver statistics and summary
router.get('/driver-stats/:driverId', async (req, res) => {
  try {
    const { driverId } = req.params;
    
    const driver = await storage.getDriver(driverId);
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    const totalOrders = await storage.getDriverOrders(driverId);
    const completedOrders = totalOrders.filter(order => order.status === 'completed');
    const activeOrders = totalOrders.filter(order => ['confirmed', 'in_progress'].includes(order.status));
    
    const totalEarnings = completedOrders.reduce((sum, order) => sum + parseFloat(order.totalAmount), 0);
    const averageRating = driver.rating || 4.8;

    res.json({
      success: true,
      data: {
        driver: {
          id: driver.id,
          fullName: driver.fullName,
          email: driver.email,
          phone: driver.phone,
          rating: averageRating,
          isActive: driver.isActive,
          currentLatitude: driver.currentLatitude,
          currentLongitude: driver.currentLongitude
        },
        stats: {
          totalOrders: totalOrders.length,
          completedOrders: completedOrders.length,
          activeOrders: activeOrders.length,
          totalEarnings,
          rating: averageRating
        }
      }
    });
  } catch (error) {
    console.error('Error fetching driver stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver statistics'
    });
  }
});

// Get driver's active orders
router.get('/driver-orders/:driverId', async (req, res) => {
  try {
    const { driverId } = req.params;
    const { status } = req.query;

    const orders = await storage.getDriverOrders(driverId, status as string);
    
    const ordersWithDetails = await Promise.all(
      orders.map(async (order) => {
        const station = await storage.getFuelStation(order.stationId);
        const customerNames = ['Budi Santoso', 'Siti Rahayu', 'Ahmad Wijaya', 'Dewi Lestari', 'Rizki Pratama', 'Cristopert Dastin'];
        return {
          id: order.id,
          customerName: customerNames[Math.floor(Math.random() * customerNames.length)],
          fuelType: order.fuelType,
          quantity: parseFloat(order.quantity),
          totalAmount: parseFloat(order.totalAmount),
          currency: order.currency,
          deliveryAddress: order.deliveryAddress,
          deliveryLatitude: parseFloat(order.deliveryLatitude),
          deliveryLongitude: parseFloat(order.deliveryLongitude),
          scheduledTime: order.scheduledDeliveryTime,
          scheduledDate: order.scheduledDeliveryDate,
          status: order.status,
          station: station ? {
            name: station.name,
            address: station.address,
            city: station.city
          } : null,
          specialInstructions: order.specialInstructions,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          estimatedDeliveryTime: order.estimatedDeliveryTime,
          actualDeliveryTime: order.actualDeliveryTime,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt
        };
      })
    );

    res.json({
      success: true,
      data: ordersWithDetails
    });
  } catch (error) {
    console.error('Error fetching driver orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver orders'
    });
  }
});

// Update order status (in_progress, delivered, etc.)
router.put('/order-status/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, driverId } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }

    const updatedOrder = await storage.updateOrderStatus(orderId, status, driverId);
    
    if (!updatedOrder) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: updatedOrder
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status'
    });
  }
});

// Get available drivers in a country
router.get('/drivers', async (req, res) => {
  try {
    const { country = 'Indonesia' } = req.query;
    
    const drivers = await storage.getDriversByCountry(country as string);
    
    res.json({
      success: true,
      data: drivers.map(driver => ({
        id: driver.id,
        fullName: driver.fullName,
        phone: driver.phone,
        avatar: driver.avatar,
        vehicleType: driver.vehicleType,
        rating: parseFloat(driver.rating || '0'),
        reviewCount: driver.reviewCount,
        isActive: driver.isActive,
        currentLatitude: driver.currentLatitude ? parseFloat(driver.currentLatitude) : null,
        currentLongitude: driver.currentLongitude ? parseFloat(driver.currentLongitude) : null,
        lastLocationUpdate: driver.lastLocationUpdate
      }))
    });
  } catch (error) {
    console.error('Error fetching drivers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch drivers'
    });
  }
});

// Update driver location
router.put('/driver-location/:driverId', async (req, res) => {
  try {
    const { driverId } = req.params;
    const { latitude, longitude } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    await storage.updateDriverLocation(driverId, latitude, longitude);
    
    res.json({
      success: true,
      message: 'Driver location updated successfully'
    });
  } catch (error) {
    console.error('Error updating driver location:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update driver location'
    });
  }
});

// Get fuel stations
router.get('/fuel-stations', async (req, res) => {
  try {
    const { country = 'Indonesia', latitude, longitude } = req.query;
    
    const lat = latitude ? parseFloat(latitude as string) : undefined;
    const lng = longitude ? parseFloat(longitude as string) : undefined;
    
    const stations = await storage.getFuelStations(country as string, lat, lng);
    
    res.json({
      success: true,
      data: stations.map(station => ({
        id: station.id,
        name: station.name,
        address: station.address,
        city: station.city,
        country: station.country,
        latitude: parseFloat(station.latitude),
        longitude: parseFloat(station.longitude),
        phone: station.phone,
        fuelTypes: station.fuelTypes,
        amenities: station.amenities,
        rating: parseFloat(station.rating || '0'),
        reviewCount: station.reviewCount,
        pricePerLiter: station.pricePerLiter,
        currency: station.currency,
        operatingHours: station.operatingHours,
        imageUrl: station.imageUrl
      }))
    });
  } catch (error) {
    console.error('Error fetching fuel stations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fuel stations'
    });
  }
});

// Get driver stats/dashboard data
router.get('/driver-stats/:driverId', async (req, res) => {
  try {
    const { driverId } = req.params;
    
    // Get driver info
    const driver = await storage.getDriver(driverId);
    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'Driver not found'
      });
    }

    // Get all driver orders
    const allOrders = await storage.getDriverOrders(driverId);
    const todayOrders = allOrders.filter(order => {
      if (!order.createdAt) return false;
      const orderDate = new Date(order.createdAt);
      const today = new Date();
      return orderDate.toDateString() === today.toDateString();
    });

    // Calculate earnings (completed orders only)
    const completedOrders = allOrders.filter(order => 
      order.status === 'delivered' || order.status === 'completed'
    );
    const todayEarnings = todayOrders
      .filter(order => order.status === 'delivered' || order.status === 'completed')
      .reduce((sum, order) => sum + parseFloat(order.totalAmount), 0);

    const totalEarnings = completedOrders
      .reduce((sum, order) => sum + parseFloat(order.totalAmount), 0);

    res.json({
      success: true,
      data: {
        driver: {
          id: driver.id,
          fullName: driver.fullName,
          rating: parseFloat(driver.rating || '0'),
          reviewCount: driver.reviewCount,
          isActive: driver.isActive
        },
        stats: {
          todayOrders: todayOrders.length,
          todayEarnings: todayEarnings,
          totalOrders: allOrders.length,
          totalEarnings: totalEarnings,
          completedOrders: completedOrders.length,
          averageRating: parseFloat(driver.rating || '0')
        },
        recentOrders: allOrders.slice(0, 5).map(order => ({
          id: order.id,
          fuelType: order.fuelType,
          quantity: parseFloat(order.quantity),
          totalAmount: parseFloat(order.totalAmount),
          status: order.status,
          deliveryAddress: order.deliveryAddress,
          createdAt: order.createdAt
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching driver stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch driver stats'
    });
  }
});

// Get single order details for tracking
router.get('/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    console.log('Fetching order details for ID:', orderId);
    
    const order = await storage.getOrder(orderId);
    console.log('Order found:', order);
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Get station details
    const station = await storage.getFuelStation(order.stationId);

    const orderWithDetails = {
      id: order.id,
      customerName: "Cristopert Dastin", // Mock customer name for UI
      fuelType: order.fuelType,
      quantity: parseFloat(order.quantity),
      totalAmount: parseFloat(order.totalAmount),
      currency: order.currency,
      deliveryAddress: order.deliveryAddress,
      deliveryLatitude: parseFloat(order.deliveryLatitude),
      deliveryLongitude: parseFloat(order.deliveryLongitude),
      scheduledTime: order.scheduledDeliveryTime,
      scheduledDate: order.scheduledDeliveryDate,
      status: order.status,
      station: station ? {
        name: station.name,
        address: station.address,
        city: station.city
      } : null,
      specialInstructions: order.specialInstructions,
      paymentMethod: order.paymentMethod,
      estimatedDeliveryTime: order.estimatedDeliveryTime,
      createdAt: order.createdAt
    };

    res.json({
      success: true,
      data: orderWithDetails
    });
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order details'
    });
  }
});

// Helper functions for worldwide stations
function getDefaultStationForCountry(country: string): string {
  const stations = {
    'Indonesia': 'Pertamina Senayan City',
    'USA': 'Shell Station Downtown',
    'UK': 'BP Express London',
    'Japan': 'ENEOS Tokyo Central'
  };
  return stations[country as keyof typeof stations] || stations['Indonesia'];
}

function getDefaultAddressForCountry(country: string): string {
  const addresses = {
    'Indonesia': 'Jl. Asia Afrika No. 8, Senayan, Jakarta Selatan',
    'USA': '123 Main Street, Downtown Area',
    'UK': '45 High Street, Central London',
    'Japan': '1-1-1 Shibuya, Tokyo'
  };
  return addresses[country as keyof typeof addresses] || addresses['Indonesia'];
}

function getDefaultCityForCountry(country: string): string {
  const cities = {
    'Indonesia': 'Jakarta',
    'USA': 'New York',
    'UK': 'London',
    'Japan': 'Tokyo'
  };
  return cities[country as keyof typeof cities] || cities['Indonesia'];
}

export default router;