import { storage } from '../storage';
import type { InsertFuelStation, InsertDriver } from '@shared/schema';

// Sample fuel stations data by country
const sampleFuelStations: InsertFuelStation[] = [
  // Indonesia
  {
    name: 'Shell Sudirman',
    address: 'Jl. Jenderal Sudirman No. 1, Jakarta Pusat',
    city: 'Jakarta',
    country: 'Indonesia',
    countryCode: 'ID',
    latitude: '-6.2088',
    longitude: '106.8456',
    phone: '+62 21 5551234',
    fuelTypes: ['Regular', 'Premium', 'Diesel'],
    amenities: ['Car Wash', 'Convenience Store', 'ATM'],
    pricePerLiter: { regular: 1.20, premium: 1.40, diesel: 1.15 },
    currency: 'IDR',
    rating: '4.5',
    reviewCount: 128,
    imageUrl: '/assets/station-shell.jpg',
    operatingHours: {
      monday: '24 hours',
      tuesday: '24 hours',
      wednesday: '24 hours',
      thursday: '24 hours',
      friday: '24 hours',
      saturday: '24 hours',
      sunday: '24 hours'
    }
  },
  {
    name: 'Pertamina Gatot Subroto',
    address: 'Jl. Gatot Subroto Kav. 32-34, Jakarta Selatan',
    city: 'Jakarta',
    country: 'Indonesia',
    countryCode: 'ID',
    latitude: '-6.2146',
    longitude: '106.8317',
    phone: '+62 21 5255678',
    fuelTypes: ['Pertalite', 'Pertamax', 'Dexlite'],
    amenities: ['Convenience Store', 'Rest Area'],
    pricePerLiter: { pertalite: 1.10, pertamax: 1.35, dexlite: 1.20 },
    currency: 'IDR',
    rating: '4.2',
    reviewCount: 89,
    imageUrl: '/assets/station-pertamina.jpg'
  },
  
  // Singapore
  {
    name: 'Shell Orchard',
    address: '181 Orchard Road, Singapore',
    city: 'Singapore',
    country: 'Singapore',
    countryCode: 'SG',
    latitude: '1.3021',
    longitude: '103.8378',
    phone: '+65 6234 5678',
    fuelTypes: ['Regular', 'Premium', 'Diesel'],
    amenities: ['Car Wash', 'Select Store', 'ATM'],
    pricePerLiter: { regular: 1.55, premium: 1.75, diesel: 1.45 },
    currency: 'SGD',
    rating: '4.7',
    reviewCount: 245,
    imageUrl: '/assets/station-shell-sg.jpg'
  },
  
  // Japan
  {
    name: 'ENEOS Shibuya',
    address: '2-1-1 Shibuya, Shibuya City, Tokyo',
    city: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: '35.6580',
    longitude: '139.7016',
    phone: '+81 3 1234 5678',
    fuelTypes: ['Regular', 'High Octane', 'Diesel'],
    amenities: ['Car Wash', 'Convenience Store'],
    pricePerLiter: { regular: 170, 'high-octane': 180, diesel: 160 },
    currency: 'JPY',
    rating: '4.8',
    reviewCount: 156
  },
  
  // UK
  {
    name: 'BP Oxford Street',
    address: '456 Oxford Street, London W1C 1AP',
    city: 'London',
    country: 'UK',
    countryCode: 'GB',
    latitude: '51.5154',
    longitude: '-0.1423',
    phone: '+44 20 7946 0958',
    fuelTypes: ['Unleaded', 'Super Unleaded', 'Diesel'],
    amenities: ['M&S Simply Food', 'Car Wash', 'ATM'],
    pricePerLiter: { unleaded: 1.45, 'super-unleaded': 1.55, diesel: 1.48 },
    currency: 'GBP',
    rating: '4.3',
    reviewCount: 198
  },
  
  // USA
  {
    name: 'Chevron Times Square',
    address: '1556 Broadway, New York, NY 10036',
    city: 'New York',
    country: 'USA',
    countryCode: 'US',
    latitude: '40.7589',
    longitude: '-73.9851',
    phone: '+1 212 555 0123',
    fuelTypes: ['Regular', 'Mid-Grade', 'Premium', 'Diesel'],
    amenities: ['Convenience Store', 'Car Wash', 'ATM'],
    pricePerLiter: { regular: 0.95, 'mid-grade': 1.05, premium: 1.15, diesel: 1.00 },
    currency: 'USD',
    rating: '4.1',
    reviewCount: 324
  }
];

// Sample drivers data by country
const sampleDrivers: InsertDriver[] = [
  // Indonesia
  {
    fullName: 'Ahmad Rahman',
    phone: '+62 812-3456-7890',
    email: 'ahmad.rahman@fuelfriend.id',
    avatar: '👨🏽',
    vehicleType: 'Fuel Friend',
    licenseNumber: 'ID-JAK-001234',
    rating: '4.9',
    reviewCount: 156,
    country: 'Indonesia',
    currentLatitude: '-6.2088',
    currentLongitude: '106.8456',
    lastLocationUpdate: new Date(),
    isActive: true
  },
  {
    fullName: 'Budi Santoso',
    phone: '+62 813-9876-5432',
    email: 'budi.santoso@fuelfriend.id',
    avatar: '👨🏽‍💼',
    vehicleType: 'Fuel Friend',
    licenseNumber: 'ID-JAK-005678',
    rating: '4.8',
    reviewCount: 203,
    country: 'Indonesia',
    currentLatitude: '-6.1751',
    currentLongitude: '106.8650',
    lastLocationUpdate: new Date(),
    isActive: true
  },
  
  // Singapore
  {
    fullName: 'Wei Ming Tan',
    phone: '+65 9123-4567',
    email: 'weiming.tan@fuelfriend.sg',
    avatar: '👨🏻',
    vehicleType: 'Fuel Friend',
    licenseNumber: 'SG-001234',
    rating: '4.8',
    reviewCount: 187,
    country: 'Singapore',
    currentLatitude: '1.3521',
    currentLongitude: '103.8198',
    lastLocationUpdate: new Date(),
    isActive: true
  },
  
  // Japan
  {
    fullName: 'Hiroshi Tanaka',
    phone: '+81 90-1234-5678',
    email: 'hiroshi.tanaka@fuelfriend.jp',
    avatar: '👨🏻',
    vehicleType: 'Fuel Friend',
    licenseNumber: 'JP-TKY-123456',
    rating: '4.9',
    reviewCount: 294,
    country: 'Japan',
    currentLatitude: '35.6762',
    currentLongitude: '139.6503',
    lastLocationUpdate: new Date(),
    isActive: true
  },
  
  // UK
  {
    fullName: 'James Wilson',
    phone: '+44 7123-456789',
    email: 'james.wilson@fuelfriend.co.uk',
    avatar: '👨🏼',
    vehicleType: 'Fuel Friend',
    licenseNumber: 'UK-LON-AB123CD',
    rating: '4.7',
    reviewCount: 178,
    country: 'UK',
    currentLatitude: '51.5074',
    currentLongitude: '-0.1278',
    lastLocationUpdate: new Date(),
    isActive: true
  },
  
  // USA
  {
    fullName: 'Michael Johnson',
    phone: '+1 555-123-4567',
    email: 'michael.johnson@fuelfriend.com',
    avatar: '👨🏼',
    vehicleType: 'Fuel Friend',
    licenseNumber: 'NY-123456789',
    rating: '4.6',
    reviewCount: 245,
    country: 'USA',
    currentLatitude: '40.7128',
    currentLongitude: '-74.0060',
    lastLocationUpdate: new Date(),
    isActive: true
  }
];

export async function seedInitialData(): Promise<void> {
  try {
    
    // Check if data already exists
    const existingStations = await storage.getFuelStations();
    const existingDrivers = await storage.getDriversByCountry('Indonesia');
    
    if (existingStations.length === 0) {
      for (const station of sampleFuelStations) {
        await storage.createFuelStation(station);
        console.log(`✅ Created station: ${station.name} in ${station.city}, ${station.country}`);
      }
    } else {
    }
    
    if (existingDrivers.length === 0) {
      for (const driver of sampleDrivers) {
        await storage.createDriver(driver);
        console.log(`✅ Created driver: ${driver.fullName} in ${driver.country}`);
      }
    } else {
    }
    
  } catch (error) {
    console.error('❌ Error seeding initial data:', error);
    throw error;
  }
}

// Auto-seed on first run
if (process.env.NODE_ENV === 'development') {
  // Small delay to ensure database connection is ready
  setTimeout(() => {
    seedInitialData().catch(console.error);
  }, 2000);
}