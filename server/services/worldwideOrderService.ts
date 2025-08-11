// Worldwide Order Service with Currency Support
import { orders, fuelStations } from "@shared/schema";
import { desc, eq, and, sql } from "drizzle-orm";
import { db } from "../db";

interface WorldwideOrderData {
  customerName: string;
  fuelType: string;
  quantity: number;
  currency: string;
  country: string;
  city: string;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  scheduledTime: string;
  specialInstructions?: string;
}

// Fuel pricing by country/currency (per liter)
const FUEL_PRICING: Record<string, Record<string, number>> = {
  // North America
  'USD': { gasoline: 1.15, diesel: 1.25, premium: 1.35 },
  'CAD': { gasoline: 1.45, diesel: 1.55, premium: 1.65 },
  'MXN': { gasoline: 22.50, diesel: 24.80, premium: 26.20 },
  
  // Europe
  'EUR': { gasoline: 1.65, diesel: 1.55, premium: 1.85 },
  'GBP': { gasoline: 1.45, diesel: 1.52, premium: 1.65 },
  'CHF': { gasoline: 1.75, diesel: 1.68, premium: 1.95 },
  'SEK': { gasoline: 16.50, diesel: 17.20, premium: 18.80 },
  'NOK': { gasoline: 18.20, diesel: 17.90, premium: 20.10 },
  'DKK': { gasoline: 11.80, diesel: 12.10, premium: 13.50 },
  'PLN': { gasoline: 6.20, diesel: 6.50, premium: 7.10 },
  'CZK': { gasoline: 35.50, diesel: 36.80, premium: 39.20 },
  'HUF': { gasoline: 485, diesel: 495, premium: 525 },
  'RUB': { gasoline: 52.80, diesel: 54.20, premium: 58.50 },
  'TRY': { gasoline: 28.50, diesel: 29.80, premium: 32.20 },
  
  // Asia-Pacific
  'JPY': { gasoline: 165, diesel: 145, premium: 175 },
  'CNY': { gasoline: 8.20, diesel: 7.85, premium: 9.10 },
  'KRW': { gasoline: 1580, diesel: 1450, premium: 1720 },
  'INR': { gasoline: 108, diesel: 98, premium: 118 },
  'IDR': { gasoline: 10500, diesel: 10900, premium: 12000 },
  'THB': { gasoline: 38.50, diesel: 35.20, premium: 42.80 },
  'VND': { gasoline: 24500, diesel: 23200, premium: 26800 },
  'MYR': { gasoline: 2.45, diesel: 2.15, premium: 2.75 },
  'SGD': { gasoline: 2.85, diesel: 2.65, premium: 3.15 },
  'PHP': { gasoline: 58.50, diesel: 52.80, premium: 65.20 },
  'AUD': { gasoline: 1.85, diesel: 1.75, premium: 2.05 },
  'NZD': { gasoline: 2.25, diesel: 1.95, premium: 2.45 },
  'HKD': { gasoline: 18.50, diesel: 16.80, premium: 20.20 },
  'TWD': { gasoline: 32.50, diesel: 29.80, premium: 35.80 },
  
  // Middle East & Africa
  'AED': { gasoline: 2.85, diesel: 3.05, premium: 3.25 },
  'SAR': { gasoline: 2.18, diesel: 1.37, premium: 2.47 },
  'QAR': { gasoline: 2.10, diesel: 2.00, premium: 2.35 },
  'KWD': { gasoline: 0.29, diesel: 0.30, premium: 0.35 },
  'BHD': { gasoline: 0.32, diesel: 0.34, premium: 0.38 },
  'OMR': { gasoline: 0.52, diesel: 0.48, premium: 0.58 },
  'ILS': { gasoline: 6.85, diesel: 6.45, premium: 7.25 },
  'EGP': { gasoline: 14.50, diesel: 7.25, premium: 16.80 },
  'ZAR': { gasoline: 22.50, diesel: 21.80, premium: 24.20 },
  'NGN': { gasoline: 617, diesel: 950, premium: 720 },
  'KES': { gasoline: 180, diesel: 165, premium: 195 },
  'GHS': { gasoline: 13.20, diesel: 14.80, premium: 15.50 },
  'MAD': { gasoline: 14.50, diesel: 12.80, premium: 16.20 },
  
  // South America
  'BRL': { gasoline: 5.85, diesel: 5.95, premium: 6.45 },
  'ARS': { gasoline: 795, diesel: 820, premium: 885 },
  'CLP': { gasoline: 1350, diesel: 1280, premium: 1450 },
  'COP': { gasoline: 14500, diesel: 13800, premium: 15800 },
  'PEN': { gasoline: 18.50, diesel: 16.80, premium: 20.20 },
  'UYU': { gasoline: 62.50, diesel: 58.80, premium: 68.20 },
};

// Global fuel station templates by region
const STATION_TEMPLATES = {
  'USD': ['Shell', 'Exxon', 'Chevron', '76', 'BP', 'Mobil'],
  'EUR': ['Shell', 'BP', 'Total', 'Esso', 'Q8', 'Agip'],
  'GBP': ['Shell', 'BP', 'Esso', 'Texaco', 'Jet', 'Gulf'],
  'JPY': ['ENEOS', 'IDEMITSU', 'Shell', 'Cosmo Oil', 'Esso'],
  'CNY': ['Sinopec', 'PetroChina', 'CNOOC', 'Shell', 'BP'],
  'INR': ['Indian Oil', 'Bharat Petroleum', 'Hindustan Petroleum', 'Shell', 'BP'],
  'IDR': ['Pertamina', 'Shell', 'BP', 'Total', 'Vivo'],
  'AED': ['ADNOC', 'EPPCO', 'Shell', 'BP', 'Total'],
  'SAR': ['Saudi Aramco', 'Shell', 'BP', 'Total', 'Mobil'],
  'BRL': ['Petrobras', 'Shell', 'BP', 'Ipiranga', 'Raizen'],
  'AUD': ['Shell', 'BP', 'Caltex', '7-Eleven', 'United'],
  'default': ['Shell', 'BP', 'Total', 'ExxonMobil', 'Chevron']
};

class WorldwideOrderService {
  
  // Generate worldwide order with location-based pricing
  async generateWorldwideOrder(locationData: {
    latitude: number;
    longitude: number;
    country: string;
    currency: string;
    city?: string;
  }): Promise<WorldwideOrderData> {
    
    const { currency, country, city, latitude, longitude } = locationData;
    
    // Get pricing for this currency
    const pricing = FUEL_PRICING[currency] || FUEL_PRICING['USD'];
    
    // Generate random customer names by region
    const customerNames = this.getCustomerNamesByRegion(currency);
    const customerName = customerNames[Math.floor(Math.random() * customerNames.length)];
    
    // Generate random fuel order
    const fuelTypes = ['gasoline', 'diesel', 'premium'];
    const fuelType = fuelTypes[Math.floor(Math.random() * fuelTypes.length)];
    const quantity = Math.floor(Math.random() * 40) + 10; // 10-50 liters
    
    const pricePerLiter = pricing[fuelType];
    const totalAmount = Math.round(pricePerLiter * quantity * 100) / 100;
    
    // Generate delivery address
    const address = this.generateDeliveryAddress(country, city || 'Downtown', latitude, longitude);
    
    // Generate random time
    const hour = Math.floor(Math.random() * 12) + 8; // 8 AM to 8 PM
    const minute = Math.floor(Math.random() * 4) * 15; // 0, 15, 30, 45
    const scheduledTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    
    return {
      customerName,
      fuelType,
      quantity,
      currency,
      country,
      city: city || 'City Center',
      deliveryAddress: address,
      deliveryLatitude: latitude + (Math.random() - 0.5) * 0.02, // Small random offset
      deliveryLongitude: longitude + (Math.random() - 0.5) * 0.02,
      scheduledTime,
      specialInstructions: this.generateSpecialInstructions(currency),
    };
  }
  
  // Get region-appropriate customer names
  private getCustomerNamesByRegion(currency: string): string[] {
    const namesByRegion: Record<string, string[]> = {
      'USD': ['Michael Johnson', 'Sarah Williams', 'David Brown', 'Lisa Davis', 'Robert Miller', 'Jennifer Wilson'],
      'EUR': ['Hans Mueller', 'Marie Dubois', 'Luigi Rossi', 'Carmen Garcia', 'Jan van Berg', 'Anna Schmidt'],
      'GBP': ['James Smith', 'Emma Thompson', 'Oliver Johnson', 'Charlotte Brown', 'William Taylor', 'Sophie Wilson'],
      'JPY': ['Takeshi Yamamoto', 'Yuki Tanaka', 'Hiroshi Sato', 'Akiko Suzuki', 'Kenji Watanabe', 'Mika Ito'],
      'CNY': ['Li Wei', 'Wang Mei', 'Zhang Ming', 'Liu Yan', 'Chen Hao', 'Zhou Lin'],
      'INR': ['Raj Patel', 'Priya Sharma', 'Amit Kumar', 'Sneha Gupta', 'Vikram Singh', 'Anjali Reddy'],
      'IDR': ['Budi Santoso', 'Siti Rahayu', 'Ahmad Wijaya', 'Dewi Lestari', 'Rizki Pratama', 'Maya Sari'],
      'KRW': ['Park Min-jun', 'Kim So-young', 'Lee Dong-hyun', 'Choi Ji-hye', 'Jung Woo-jin', 'Han Yu-jin'],
      'THB': ['Somchai Jaidee', 'Siriporn Kaewjai', 'Niran Boonmee', 'Malee Suksai', 'Wichai Thongsuk', 'Pranee Chaidee'],
      'AED': ['Ahmed Al-Rashid', 'Fatima Al-Zahra', 'Omar Al-Mansouri', 'Aisha Al-Qasimi', 'Khalid Al-Maktoum', 'Mariam Al-Nahyan'],
      'BRL': ['Carlos Silva', 'Ana Santos', 'João Oliveira', 'Maria Souza', 'Paulo Costa', 'Lucia Pereira'],
      'AUD': ['Jack Thompson', 'Emily Wilson', 'Liam Anderson', 'Olivia Martin', 'Noah Taylor', 'Ava Johnson'],
    };
    
    return namesByRegion[currency] || namesByRegion['USD'];
  }
  
  // Generate realistic delivery addresses by region
  private generateDeliveryAddress(country: string, city: string, lat: number, lng: number): string {
    const addressTemplates: Record<string, string[]> = {
      'Indonesia': [
        `Jl. Sudirman No. ${Math.floor(Math.random() * 200) + 1}, ${city}`,
        `Jl. Thamrin No. ${Math.floor(Math.random() * 150) + 1}, ${city}`,
        `Jl. Gatot Subroto No. ${Math.floor(Math.random() * 300) + 1}, ${city}`,
        `Jl. Kuningan No. ${Math.floor(Math.random() * 100) + 1}, ${city}`,
      ],
      'United States': [
        `${Math.floor(Math.random() * 9999) + 1} Main Street, ${city}`,
        `${Math.floor(Math.random() * 9999) + 1} Oak Avenue, ${city}`,
        `${Math.floor(Math.random() * 9999) + 1} Pine Street, ${city}`,
        `${Math.floor(Math.random() * 9999) + 1} Elm Road, ${city}`,
      ],
      'United Kingdom': [
        `${Math.floor(Math.random() * 200) + 1} High Street, ${city}`,
        `${Math.floor(Math.random() * 100) + 1} Victoria Road, ${city}`,
        `${Math.floor(Math.random() * 150) + 1} Church Lane, ${city}`,
        `${Math.floor(Math.random() * 80) + 1} King's Road, ${city}`,
      ],
      'Japan': [
        `${Math.floor(Math.random() * 10) + 1}-${Math.floor(Math.random() * 20) + 1}-${Math.floor(Math.random() * 30) + 1} Shibuya, ${city}`,
        `${Math.floor(Math.random() * 10) + 1}-${Math.floor(Math.random() * 20) + 1}-${Math.floor(Math.random() * 30) + 1} Shinjuku, ${city}`,
        `${Math.floor(Math.random() * 10) + 1}-${Math.floor(Math.random() * 20) + 1}-${Math.floor(Math.random() * 30) + 1} Ginza, ${city}`,
      ],
      'default': [
        `${Math.floor(Math.random() * 999) + 1} Central Street, ${city}`,
        `${Math.floor(Math.random() * 999) + 1} Business District, ${city}`,
        `${Math.floor(Math.random() * 999) + 1} Downtown Area, ${city}`,
      ]
    };
    
    const templates = addressTemplates[country] || addressTemplates['default'];
    return templates[Math.floor(Math.random() * templates.length)];
  }
  
  // Generate region-appropriate special instructions
  private generateSpecialInstructions(currency: string): string {
    const instructions: Record<string, string[]> = {
      'USD': ['Call when you arrive', 'Ring doorbell twice', 'Use side entrance', 'Ask for parking pass'],
      'EUR': ['Ring the bell at main entrance', 'Call security first', 'Use building entrance code', 'Ask for visitor parking'],
      'GBP': ['Ring the doorbell', 'Use the main entrance', 'Call when arriving', 'Park in visitor bay'],
      'JPY': ['Please call upon arrival', 'Use elevator to floor 5', 'Ring apartment bell', 'Show ID to security'],
      'CNY': ['Call before arrival', 'Use main building entrance', 'Ask security for directions', 'Park in designated area'],
      'INR': ['Call when you reach', 'Ask watchman for directions', 'Use main gate entrance', 'Ring doorbell'],
      'IDR': ['Hubungi security dulu', 'Gunakan pintu masuk utama', 'Tanya ke satpam', 'Ring apartment bell'],
      'KRW': ['문앞에서 전화주세요', '정문으로 들어오세요', '경비실에 먼저 연락', '방문증 받아주세요'],
      'THB': ['โทรเมื่อมาถึง', 'ใช้ทางเข้าหลัก', 'ติดต่อรปภ.ก่อน', 'จอดที่ลานจอดรถ'],
      'AED': ['اتصل عند الوصول', 'استخدم المدخل الرئيسي', 'اطلب من الأمن', 'أظهر الهوية'],
      'BRL': ['Ligue quando chegar', 'Use a entrada principal', 'Fale com a portaria', 'Toque a campainha'],
      'AUD': ['Call when you arrive', 'Use main entrance', 'Check in with security', 'Ring the buzzer'],
    };
    
    const regionInstructions = instructions[currency] || instructions['USD'];
    return regionInstructions[Math.floor(Math.random() * regionInstructions.length)];
  }
  
  // Get station name for region
  getStationForRegion(currency: string): { name: string; address: string; city: string } {
    const stations = STATION_TEMPLATES[currency as keyof typeof STATION_TEMPLATES] || STATION_TEMPLATES['default'];
    const stationBrand = stations[Math.floor(Math.random() * stations.length)];
    
    return {
      name: `${stationBrand} Station`,
      address: `${stationBrand} Fuel Center, Downtown`,
      city: 'City Center'
    };
  }
}

export const worldwideOrderService = new WorldwideOrderService();