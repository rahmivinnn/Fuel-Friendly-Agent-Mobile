import { db } from "./db";
import { fuelStations, drivers, orders, users, userSettings } from "@shared/schema";
import bcrypt from "bcryptjs";

export async function seedDatabase() {
  try {
    console.log("🌱 Starting database seeding...");

    // Create test users
    const hashedPassword = await bcrypt.hash("password123", 10);
    
    const testUsers = await db.insert(users).values([
      {
        username: "john_doe",
        email: "john@example.com",
        phone: "+1234567890",
        fullName: "John Doe",
        password: hashedPassword,
        isEmailVerified: true,
        isPhoneVerified: true,
      },
      {
        username: "jane_smith", 
        email: "jane@example.com",
        phone: "+1234567891",
        fullName: "Jane Smith",
        password: hashedPassword,
        isEmailVerified: true,
        isPhoneVerified: true,
      },
      {
        username: "mike_wilson",
        email: "mike@example.com", 
        phone: "+1234567892",
        fullName: "Mike Wilson",
        password: hashedPassword,
        isEmailVerified: true,
        isPhoneVerified: true,
      }
    ]).returning();

    console.log(`✅ Created ${testUsers.length} test users`);

    // Create fuel stations with realistic data
    const stationData = [
      {
        name: "Shell Downtown",
        address: "123 Main Street",
        city: "Jakarta",
        country: "Indonesia", 
        countryCode: "ID",
        latitude: "-6.2088",
        longitude: "106.8456",
        phone: "+62123456789",
        operatingHours: {
          monday: "06:00-22:00",
          tuesday: "06:00-22:00", 
          wednesday: "06:00-22:00",
          thursday: "06:00-22:00",
          friday: "06:00-22:00",
          saturday: "06:00-22:00",
          sunday: "07:00-21:00"
        },
        fuelTypes: ["gasoline", "premium", "diesel"],
        amenities: ["restroom", "convenience_store", "atm", "car_wash"],
        rating: "4.5",
        reviewCount: 128,
        pricePerLiter: {
          gasoline: 10500,
          premium: 11200,
          diesel: 10800
        },
        currency: "IDR",
        imageUrl: "https://example.com/shell-downtown.jpg"
      },
      {
        name: "Pertamina Kemang",
        address: "456 Kemang Road",
        city: "Jakarta",
        country: "Indonesia",
        countryCode: "ID", 
        latitude: "-6.2615",
        longitude: "106.8106",
        phone: "+62123456790",
        operatingHours: {
          monday: "24/7",
          tuesday: "24/7",
          wednesday: "24/7", 
          thursday: "24/7",
          friday: "24/7",
          saturday: "24/7",
          sunday: "24/7"
        },
        fuelTypes: ["gasoline", "premium", "diesel", "electric"],
        amenities: ["restroom", "convenience_store", "food_court", "charging_station"],
        rating: "4.7",
        reviewCount: 95,
        pricePerLiter: {
          gasoline: 10400,
          premium: 11100,
          diesel: 10700
        },
        currency: "IDR",
        imageUrl: "https://example.com/pertamina-kemang.jpg"
      },
      {
        name: "BP Express Sudirman",
        address: "789 Sudirman Avenue", 
        city: "Jakarta",
        country: "Indonesia",
        countryCode: "ID",
        latitude: "-6.2297",
        longitude: "106.8175",
        phone: "+62123456791",
        operatingHours: {
          monday: "05:00-23:00",
          tuesday: "05:00-23:00",
          wednesday: "05:00-23:00",
          thursday: "05:00-23:00", 
          friday: "05:00-23:00",
          saturday: "05:00-23:00",
          sunday: "06:00-22:00"
        },
        fuelTypes: ["gasoline", "premium", "diesel"],
        amenities: ["restroom", "convenience_store", "wifi"],
        rating: "4.3",
        reviewCount: 76,
        pricePerLiter: {
          gasoline: 10600,
          premium: 11300,
          diesel: 10900
        },
        currency: "IDR",
        imageUrl: "https://example.com/bp-sudirman.jpg"
      },
      {
        name: "Total Menteng",
        address: "321 Menteng Square",
        city: "Jakarta", 
        country: "Indonesia",
        countryCode: "ID",
        latitude: "-6.1944",
        longitude: "106.8294",
        phone: "+62123456792",
        operatingHours: {
          monday: "06:00-22:00",
          tuesday: "06:00-22:00",
          wednesday: "06:00-22:00",
          thursday: "06:00-22:00",
          friday: "06:00-22:00",
          saturday: "06:00-22:00", 
          sunday: "07:00-21:00"
        },
        fuelTypes: ["gasoline", "premium", "diesel"],
        amenities: ["restroom", "convenience_store", "tire_service"],
        rating: "4.1",
        reviewCount: 52,
        pricePerLiter: {
          gasoline: 10550,
          premium: 11250,
          diesel: 10850
        },
        currency: "IDR",
        imageUrl: "https://example.com/total-menteng.jpg"
      }
    ];

    const createdStations = await db.insert(fuelStations).values(stationData).returning();
    console.log(`✅ Created ${createdStations.length} fuel stations`);

    // Create drivers/agents
    const driverData = [
      {
        fullName: "Ahmad Rizki",
        phone: "+62812345678",
        email: "ahmad.rizki@fuelfriend.com",
        avatar: "👨🏽",
        vehicleType: "Fuel Friend",
        licenseNumber: "B1234567",
        rating: "4.8",
        reviewCount: 45,
        country: "Indonesia",
        isActive: true,
        currentLatitude: "-6.2088",
        currentLongitude: "106.8456",
        lastLocationUpdate: new Date()
      },
      {
        fullName: "Sari Wulandari", 
        phone: "+62812345679",
        email: "sari.wulandari@fuelfriend.com",
        avatar: "👩🏽",
        vehicleType: "Fuel Friend",
        licenseNumber: "B2345678",
        rating: "4.9",
        reviewCount: 67,
        country: "Indonesia",
        isActive: true,
        currentLatitude: "-6.2615",
        currentLongitude: "106.8106",
        lastLocationUpdate: new Date()
      },
      {
        fullName: "Budi Santoso",
        phone: "+62812345680",
        email: "budi.santoso@fuelfriend.com", 
        avatar: "👨🏽",
        vehicleType: "Fuel Friend",
        licenseNumber: "B3456789",
        rating: "4.6",
        reviewCount: 34,
        country: "Indonesia",
        isActive: true,
        currentLatitude: "-6.2297",
        currentLongitude: "106.8175",
        lastLocationUpdate: new Date()
      },
      {
        fullName: "Maya Indah",
        phone: "+62812345681",
        email: "maya.indah@fuelfriend.com",
        avatar: "👩🏽",
        vehicleType: "Fuel Friend", 
        licenseNumber: "B4567890",
        rating: "5.0",
        reviewCount: 28,
        country: "Indonesia",
        isActive: false, // This driver is off duty
        currentLatitude: "-6.1944",
        currentLongitude: "106.8294",
        lastLocationUpdate: new Date()
      }
    ];

    const createdDrivers = await db.insert(drivers).values(driverData).returning();
    console.log(`✅ Created ${createdDrivers.length} drivers`);

    // Create sample orders with different statuses
    const orderData = [
      {
        userId: testUsers[0].id,
        stationId: createdStations[0].id,
        driverId: createdDrivers[0].id,
        fuelType: "gasoline",
        quantity: "25.000",
        pricePerLiter: "10500.000",
        totalAmount: "262500.00",
        currency: "IDR",
        deliveryAddress: "Jl. Sudirman No. 123, Jakarta",
        deliveryLatitude: "-6.2088",
        deliveryLongitude: "106.8456",
        scheduledDeliveryDate: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
        scheduledDeliveryTime: "14:00",
        status: "confirmed",
        paymentMethod: "credit_card",
        paymentStatus: "completed", 
        paymentId: "pay_123456789",
        specialInstructions: "Please call when you arrive",
        estimatedDeliveryTime: new Date(Date.now() + 2 * 60 * 60 * 1000)
      },
      {
        userId: testUsers[1].id,
        stationId: createdStations[1].id,
        driverId: createdDrivers[1].id,
        fuelType: "premium",
        quantity: "30.000", 
        pricePerLiter: "11100.000",
        totalAmount: "333000.00",
        currency: "IDR",
        deliveryAddress: "Jl. Kemang Raya No. 456, Jakarta",
        deliveryLatitude: "-6.2615",
        deliveryLongitude: "106.8106",
        scheduledDeliveryDate: new Date(Date.now() + 1 * 60 * 60 * 1000), // 1 hour from now
        scheduledDeliveryTime: "13:30",
        status: "in_progress",
        paymentMethod: "paypal",
        paymentStatus: "completed",
        paymentId: "pay_987654321",
        specialInstructions: "Building entrance on the right side",
        estimatedDeliveryTime: new Date(Date.now() + 1 * 60 * 60 * 1000)
      },
      {
        userId: testUsers[2].id,
        stationId: createdStations[2].id, 
        driverId: null, // No driver assigned yet
        fuelType: "diesel",
        quantity: "40.000",
        pricePerLiter: "10900.000", 
        totalAmount: "436000.00",
        currency: "IDR",
        deliveryAddress: "Jl. Menteng No. 789, Jakarta",
        deliveryLatitude: "-6.1944",
        deliveryLongitude: "106.8294",
        scheduledDeliveryDate: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes from now
        scheduledDeliveryTime: "13:00",
        status: "pending", // Available for agents to accept
        paymentMethod: "credit_card",
        paymentStatus: "pending",
        paymentId: "pay_456789123",
        specialInstructions: "Security will let you in",
        estimatedDeliveryTime: new Date(Date.now() + 30 * 60 * 1000)
      },
      {
        userId: testUsers[0].id,
        stationId: createdStations[3].id,
        driverId: createdDrivers[2].id,
        fuelType: "gasoline",
        quantity: "20.000",
        pricePerLiter: "10550.000",
        totalAmount: "211000.00", 
        currency: "IDR",
        deliveryAddress: "Jl. Thamrin No. 101, Jakarta",
        deliveryLatitude: "-6.1750",
        deliveryLongitude: "106.8222",
        scheduledDeliveryDate: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
        scheduledDeliveryTime: "11:30",
        status: "delivered",
        paymentMethod: "cash",
        paymentStatus: "completed",
        paymentId: "pay_789123456",
        specialInstructions: "Leave at reception desk",
        estimatedDeliveryTime: new Date(Date.now() - 1 * 60 * 60 * 1000),
        actualDeliveryTime: new Date(Date.now() - 45 * 60 * 1000) // Delivered 45 minutes ago
      },
      {
        userId: testUsers[1].id,
        stationId: createdStations[0].id,
        driverId: null,
        fuelType: "premium",
        quantity: "15.000",
        pricePerLiter: "11200.000", 
        totalAmount: "168000.00",
        currency: "IDR",
        deliveryAddress: "Jl. Kuningan No. 234, Jakarta",
        deliveryLatitude: "-6.2383",
        deliveryLongitude: "106.8317",
        scheduledDeliveryDate: new Date(Date.now() + 45 * 60 * 1000), // 45 minutes from now
        scheduledDeliveryTime: "13:45",
        status: "pending", // Another order available for agents
        paymentMethod: "credit_card",
        paymentStatus: "pending",
        paymentId: "pay_321654987",
        specialInstructions: "Ring apartment 5B",
        estimatedDeliveryTime: new Date(Date.now() + 45 * 60 * 1000)
      }
    ];

    const createdOrders = await db.insert(orders).values(orderData).returning();
    console.log(`✅ Created ${createdOrders.length} orders`);

    // Create user settings for test users
    const settingsData = testUsers.map(user => ({
      userId: user.id,
      notificationSettings: {
        orderUpdates: true,
        paymentConfirmations: true,
        deliveryNotifications: true,
        promotionalOffers: false,
        driverUpdates: true,
        safetyAlerts: true,
        pushNotifications: true,
        smsNotifications: true,
        emailNotifications: true
      },
      preferredCurrency: "IDR",
      preferredLanguage: "en",
      darkMode: false,
      autoSync: true,
      defaultDeliveryAddress: "Jl. Example No. 123, Jakarta",
      defaultLatitude: "-6.2088",
      defaultLongitude: "106.8456"
    }));

    const createdSettings = await db.insert(userSettings).values(settingsData).returning();
    console.log(`✅ Created ${createdSettings.length} user settings`);

    console.log("🎉 Database seeding completed successfully!");
    console.log(`
📊 Summary:
- ${testUsers.length} users created
- ${createdStations.length} fuel stations created  
- ${createdDrivers.length} drivers created
- ${createdOrders.length} orders created
- ${createdSettings.length} user settings created

🚀 The fullstack application is now ready with realistic data!
    `);

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (process.argv[1] === new URL(import.meta.url).pathname) {
  seedDatabase()
    .then(() => {
      console.log("Seeding completed");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seeding failed:", error);
      process.exit(1);
    });
}