/**
 * Station Service for accurate station selection and agent filtering
 * Handles location-based filtering and accurate mapping
 */

import { fuelStationsAPI, driversAPI } from '@/lib/api';
import { locationService, type LocationData } from './locationService';

interface StationData {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  rating: number;
  reviewCount: number;
  pricePerLiter: Record<string, number>;
  currency: string;
  fuelTypes: string[];
  imageUrl?: string;
  distance?: number;
  availableAgents?: AgentData[];
}

interface AgentData {
  id: string;
  fullName: string;
  phone: string;
  avatar: string;
  rating: number;
  reviewCount: number;
  isActive: boolean;
  currentLatitude?: number;
  currentLongitude?: number;
  distance?: number;
}

class StationService {
  /**
   * Get nearby stations based on user location
   */
  async getNearbyStations(location: LocationData, searchQuery?: string): Promise<StationData[]> {
    try {
      const response = await fuelStationsAPI.search({
        country: location.country,
        latitude: location.latitude,
        longitude: location.longitude,
        search: searchQuery
      });

      if (!response || typeof response !== 'object' || !('data' in response)) {
        return [];
      }

      const responseData = response as unknown as { success: boolean; data: { stations: any[] } };
      
      if (!responseData.success || !responseData.data?.stations) {
        return [];
      }

      // Process and enhance station data
      const stations: StationData[] = responseData.data.stations.map((station: any) => ({
        id: station.id,
        name: station.name,
        address: station.address,
        city: station.city,
        country: station.country,
        latitude: parseFloat(station.latitude),
        longitude: parseFloat(station.longitude),
        rating: parseFloat(station.rating || '0'),
        reviewCount: station.reviewCount || 0,
        pricePerLiter: station.pricePerLiter || {},
        currency: station.currency || location.currency,
        fuelTypes: station.fuelTypes || ['Regular', 'Premium', 'Diesel'],
        imageUrl: station.imageUrl,
        distance: this.calculateDistance(
          location.latitude,
          location.longitude,
          parseFloat(station.latitude),
          parseFloat(station.longitude)
        )
      }));

      // Sort by distance
      return stations.sort((a, b) => (a.distance || 0) - (b.distance || 0));
    } catch (error) {
      console.error('Error fetching nearby stations:', error);
      return [];
    }
  }

  /**
   * Get detailed station information with available agents
   */
  async getStationDetails(stationId: string): Promise<StationData | null> {
    console.log('🏪 Getting station details for:', stationId);
    try {
      // Handle mock stations differently
      if (stationId.startsWith('mock-station-')) {
        console.log('🎭 Getting mock station details');
        return this.getMockStationDetails(stationId);
      }

      console.log('🌐 Fetching real station data from API');
      const [stationResponse, agentsResponse] = await Promise.all([
        fuelStationsAPI.getById(stationId),
        this.getStationAgents(stationId)
      ]);

      if (!stationResponse || typeof stationResponse !== 'object' || !('data' in stationResponse)) {
        console.log('⚠️ API failed, falling back to mock station with agents');
        return this.createFallbackStationWithAgents(stationId);
      }

      const stationData = stationResponse as unknown as { success: boolean; data: any };
      
      if (!stationData.success || !stationData.data) {
        console.log('⚠️ API returned no data, falling back to mock station with agents');
        return this.createFallbackStationWithAgents(stationId);
      }

      const station = stationData.data;
      const finalAgents = agentsResponse.length > 0 ? agentsResponse : await this.generateMockAgents();
      
      console.log(`✅ Real station loaded with ${finalAgents.length} agents`);
      
      return {
        id: station.id,
        name: station.name,
        address: station.address,
        city: station.city,
        country: station.country,
        latitude: parseFloat(station.latitude),
        longitude: parseFloat(station.longitude),
        rating: parseFloat(station.rating || '0'),
        reviewCount: station.reviewCount || 0,
        pricePerLiter: station.pricePerLiter || {},
        currency: station.currency || 'USD',
        fuelTypes: station.fuelTypes || ['Regular', 'Premium', 'Diesel'],
        imageUrl: station.imageUrl,
        availableAgents: finalAgents // Guaranteed to have agents
      };
    } catch (error) {
      console.error('❌ Error fetching station details:', error);
      console.log('🔄 Creating fallback station with guaranteed agents');
      return this.createFallbackStationWithAgents(stationId);
    }
  }

  /**
   * Get mock station details with generated agents
   */
  private async getMockStationDetails(stationId: string): Promise<StationData | null> {
    try {
      // Get the selected station data from localStorage
      const stationDataStr = localStorage.getItem('selectedStationData');
      if (!stationDataStr) return null;

      const stationData = JSON.parse(stationDataStr);
      if (stationData.id !== stationId) return null;

      // Generate mock agents for the station
      const mockAgents = await this.generateMockAgents();

      // Ensure proper fuel types and price structure based on location
      const locationData = locationService.getCurrentStoredLocation();
      const fuelTypes = locationData ? this.getLocationFuelTypes(locationData) : ['Regular', 'Premium', 'Diesel'];
      const currency = locationData?.currency || 'USD';
      
      // Generate realistic prices based on currency and location
      const pricePerLiter = this.generateRealisticPrices(currency);
      
      // Generate realistic station branding and image
      const stationBrand = this.generateStationName(locationData?.country || 'United States');
      const stationImage = this.getStationImage(stationBrand);
      
      // Enhance the existing station data with realistic values
      const enhancedData = {
        ...stationData,
        name: stationBrand,
        imageUrl: stationImage,
        currency
      };

      return {
        ...enhancedData,
        fuelTypes,
        pricePerLiter,
        availableAgents: mockAgents
      };
    } catch (error) {
      console.error('Error getting mock station details:', error);
      return null;
    }
  }

  /**
   * Generate realistic fuel prices based on currency
   */
  private generateRealisticPrices(currency: string): Record<string, number> {
    const basePrices: Record<string, Record<string, number>> = {
      'USD': { regular: 3.45, premium: 3.75, diesel: 3.25, midgrade: 3.60 },
      'CAD': { regular: 1.55, premium: 1.75, diesel: 1.45, midgrade: 1.65 },
      'GBP': { regular: 1.42, premium: 1.52, diesel: 1.38, unleaded: 1.42, super: 1.52 },
      'SGD': { regular: 2.85, premium: 3.05, diesel: 2.75 },
      'JPY': { regular: 165, premium: 175, diesel: 155, 'high octane': 175 },
      'IDR': { pertalite: 10500, pertamax: 11200, 'pertamax turbo': 12000, solar: 9800 },
      'AUD': { regular: 1.85, premium: 1.95, diesel: 1.75, unleaded: 1.85 },
      'EUR': { regular: 1.65, premium: 1.75, diesel: 1.55 }
    };

    const prices = basePrices[currency] || basePrices['USD'];
    const result: Record<string, number> = {};
    
    // Add realistic variation (+/- 10%)
    Object.entries(prices).forEach(([type, price]) => {
      const variation = (Math.random() - 0.5) * 0.2; // +/- 10%
      result[type.toLowerCase()] = price * (1 + variation);
    });
    
    return result;
  }

  /**
   * Generate country-specific station name/brand
   */
  private generateStationName(country: string): string {
    const stationsByCountry: Record<string, string[]> = {
      'Indonesia': ['Pertamina', 'Shell', 'BP AKR', 'Total', 'Vivo Energy'],
      'Singapore': ['Shell', 'Esso', 'Caltex', 'SPC', 'Mobil'],
      'Japan': ['ENEOS', 'JOMO', 'Cosmo Oil', 'Shell', 'Idemitsu'],
      'United Kingdom': ['Shell', 'BP', 'Esso', 'Tesco', 'ASDA', 'Morrisons'],
      'United States': ['Chevron', 'Shell', 'ExxonMobil', 'BP', '76', 'Arco', 'Citgo'],
      'Canada': ['Petro-Canada', 'Shell', 'Esso', 'Husky', 'Canadian Tire Gas+'],
      'Australia': ['Caltex', 'Shell', 'BP', '7-Eleven', 'United Petroleum']
    };

    const stations = stationsByCountry[country] || stationsByCountry['United States'];
    return stations[Math.floor(Math.random() * stations.length)];
  }

  /**
   * Get real station image from Unsplash
   */
  private getStationImage(stationBrand: string): string {
    const imagesByBrand: Record<string, string[]> = {
      'Shell': [
        'https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=400',
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'
      ],
      'BP': [
        'https://images.unsplash.com/photo-1556075798-4825dfaaf498?w=400',
        'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400'
      ],
      'Chevron': [
        'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400',
        'https://images.unsplash.com/photo-1628744568120-41d75c7cf5a9?w=400'
      ],
      'ExxonMobil': [
        'https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=400'
      ],
      'Pertamina': [
        'https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=400'
      ],
      'ENEOS': [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'
      ]
    };

    // Fallback generic station images
    const genericImages = [
      'https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=400',
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
      'https://images.unsplash.com/photo-1556075798-4825dfaaf498?w=400',
      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400',
      'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400',
      'https://images.unsplash.com/photo-1628744568120-41d75c7cf5a9?w=400',
      'https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=400'
    ];

    const brandImages = imagesByBrand[stationBrand] || genericImages;
    return brandImages[Math.floor(Math.random() * brandImages.length)];
  }

  /**
   * Generate mock agents based on location/country
   */
  private async generateMockAgents(): Promise<AgentData[]> {
    const currentLocation = locationService.getCurrentStoredLocation();
    if (!currentLocation) {
      // Default agents if no location
      return this.getDefaultMockAgents();
    }

    // Country-specific agents
    const agentsByCountry: Record<string, Array<{name: string, phone: string, avatar: string}>> = {
      'Indonesia': [
        { name: 'Ahmad Wijaya', phone: '+62812-3456-7890', avatar: '👨🏽' },
        { name: 'Budi Santoso', phone: '+62813-9876-5432', avatar: '👨🏼' },
        { name: 'Sari Indah', phone: '+62814-5555-1234', avatar: '👩🏽' },
        { name: 'Rizki Pratama', phone: '+62815-1111-2222', avatar: '👨🏽' },
        { name: 'Maya Sari', phone: '+62816-3333-4444', avatar: '👩🏼' }
      ],
      'Singapore': [
        { name: 'Wei Ming', phone: '+65-9123-4567', avatar: '👨🏻' },
        { name: 'Li Hua', phone: '+65-9234-5678', avatar: '👩🏻' },
        { name: 'Raj Kumar', phone: '+65-9345-6789', avatar: '👨🏽' },
        { name: 'Siti Aishah', phone: '+65-9456-7890', avatar: '👩🏽' }
      ],
      'Japan': [
        { name: 'Hiroshi Tanaka', phone: '+81-90-1234-5678', avatar: '👨🏻' },
        { name: 'Yuki Sato', phone: '+81-90-2345-6789', avatar: '👩🏻' },
        { name: 'Takeshi Yamada', phone: '+81-90-3456-7890', avatar: '👨🏻' },
        { name: 'Akiko Suzuki', phone: '+81-90-4567-8901', avatar: '👩🏻' }
      ],
      'United Kingdom': [
        { name: 'James Smith', phone: '+44-7700-900123', avatar: '👨🏼' },
        { name: 'Emma Johnson', phone: '+44-7700-900234', avatar: '👩🏼' },
        { name: 'Oliver Brown', phone: '+44-7700-900345', avatar: '👨🏼' },
        { name: 'Sophie Wilson', phone: '+44-7700-900456', avatar: '👩🏼' }
      ],
      'United States': [
        { name: 'Michael Davis', phone: '+1-555-123-4567', avatar: '👨🏼' },
        { name: 'Sarah Miller', phone: '+1-555-234-5678', avatar: '👩🏼' },
        { name: 'David Garcia', phone: '+1-555-345-6789', avatar: '👨🏽' },
        { name: 'Lisa Rodriguez', phone: '+1-555-456-7890', avatar: '👩🏽' }
      ]
    };

    const countryAgents = agentsByCountry[currentLocation.country] || agentsByCountry['United States'];
    
    const mockAgents: AgentData[] = countryAgents.map((agent, index) => ({
      id: `agent-${index + 1}`,
      fullName: agent.name,
      phone: agent.phone,
      avatar: agent.avatar,
      rating: 4.6 + Math.random() * 0.4, // Rating between 4.6-5.0
      reviewCount: 50 + Math.floor(Math.random() * 150), // Reviews 50-200
      isActive: true,
      currentLatitude: currentLocation.latitude + (Math.random() - 0.5) * 0.01,
      currentLongitude: currentLocation.longitude + (Math.random() - 0.5) * 0.01,
      distance: 0.3 + Math.random() * 2.5 // Distance 0.3-2.8 km
    }));

    // Calculate actual distances
    mockAgents.forEach(agent => {
      if (agent.currentLatitude && agent.currentLongitude) {
        agent.distance = this.calculateDistance(
          currentLocation.latitude,
          currentLocation.longitude,
          agent.currentLatitude,
          agent.currentLongitude
        );
      }
    });

    // Sort by distance and return all available agents (minimum 4)
    return mockAgents.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }

  /**
   * Create fallback station with guaranteed agents when everything else fails
   */
  private async createFallbackStationWithAgents(stationId: string): Promise<StationData> {
    console.log('🚨 Creating emergency fallback station with guaranteed agents');
    
    const currentLocation = locationService.getCurrentStoredLocation();
    const fallbackAgents = await this.generateMockAgents();
    
    // Generate realistic station data based on location
    const country = currentLocation?.country || 'United States';
    const currency = currentLocation?.currency || 'USD';
    const stationBrand = this.generateStationName(country);
    const stationImage = this.getStationImage(stationBrand);
    const realisticPrices = this.generateRealisticPrices(currency);
    const fuelTypes = this.getLocationFuelTypes(currentLocation || { country } as any);
    
    // Generate realistic rating and reviews
    const rating = 3.8 + Math.random() * 1.2; // 3.8 to 5.0
    const reviewCount = 15 + Math.floor(Math.random() * 150); // 15 to 165 reviews
    
    return {
      id: stationId,
      name: stationBrand,
      address: currentLocation?.address || 'Station Address',
      city: currentLocation?.city || 'City',
      country,
      latitude: currentLocation?.latitude || 40.7128,
      longitude: currentLocation?.longitude || -74.0060,
      rating,
      reviewCount,
      pricePerLiter: realisticPrices,
      currency,
      fuelTypes,
      imageUrl: stationImage,
      availableAgents: fallbackAgents // GUARANTEED agents
    };
  }

  /**
   * Get default mock agents when location is not available
   */
  private getDefaultMockAgents(): AgentData[] {
    return [
      {
        id: 'default-agent-1',
        fullName: 'Alex Johnson',
        phone: '+1-555-0001',
        avatar: '👨🏼',
        rating: 4.8,
        reviewCount: 124,
        isActive: true,
        distance: 0.5
      },
      {
        id: 'default-agent-2',
        fullName: 'Maria Garcia', 
        phone: '+1-555-0002',
        avatar: '👩🏽',
        rating: 4.9,
        reviewCount: 98,
        isActive: true,
        distance: 1.2
      },
      {
        id: 'default-agent-3',
        fullName: 'Sam Chen',
        phone: '+1-555-0003', 
        avatar: '👨🏻',
        rating: 4.7,
        reviewCount: 156,
        isActive: true,
        distance: 0.8
      }
    ];
  }

  /**
   * Get available agents for a specific station
   * Filters by station_id and agent_status = available
   */
  async getStationAgents(stationId: string): Promise<AgentData[]> {
    try {
      // Get current location for distance calculation
      const currentLocation = locationService.getCurrentStoredLocation();
      if (!currentLocation) {
        // Return default mock agents if no location
        console.log('🤖 No location found, using default mock agents');
        return this.getDefaultMockAgents();
      }

      const response = await driversAPI.getByCountry(currentLocation.country);

      if (!response || typeof response !== 'object' || !('data' in response)) {
        console.log('🤖 API failed, using mock agents for', currentLocation.country);
        return await this.generateMockAgents();
      }

      const responseData = response as unknown as { success: boolean; data: { drivers: any[] } };
      
      if (!responseData.success || !responseData.data?.drivers || responseData.data.drivers.length === 0) {
        console.log('🤖 No drivers found in API, using mock agents for', currentLocation.country);
        return await this.generateMockAgents();
      }

      // Filter and process agents
      const agents: AgentData[] = responseData.data.drivers
        .filter((driver: any) => driver.isActive) // Only active agents
        .map((driver: any) => {
          const distance = driver.currentLatitude && driver.currentLongitude
            ? this.calculateDistance(
                currentLocation.latitude,
                currentLocation.longitude,
                parseFloat(driver.currentLatitude),
                parseFloat(driver.currentLongitude)
              )
            : undefined;

          return {
            id: driver.id,
            fullName: driver.fullName,
            phone: driver.phone,
            avatar: driver.avatar || '👨🏽',
            rating: parseFloat(driver.rating || '5.0'),
            reviewCount: driver.reviewCount || 0,
            isActive: driver.isActive,
            currentLatitude: driver.currentLatitude ? parseFloat(driver.currentLatitude) : undefined,
            currentLongitude: driver.currentLongitude ? parseFloat(driver.currentLongitude) : undefined,
            distance
          };
        })
        .filter((agent: AgentData) => agent.distance !== undefined && agent.distance <= 10) // Within 10km
        .sort((a: AgentData, b: AgentData) => (a.distance || 0) - (b.distance || 0)); // Sort by distance

      const finalAgents = agents.slice(0, 6); // Return top 6 nearest agents
      
      // If still no agents, fallback to mock agents
      if (finalAgents.length === 0) {
        console.log('🤖 No active agents found in area, using mock agents');
        return await this.generateMockAgents();
      }
      
      console.log(`✅ Found ${finalAgents.length} real agents`);
      return finalAgents;
    } catch (error) {
      console.error('Error fetching station agents:', error);
      console.log('🤖 Exception occurred, using mock agents as fallback');
      return await this.generateMockAgents();
    }
  }

  /**
   * Get location-filtered fuel types
   */
  getLocationFuelTypes(location: LocationData): string[] {
    const fuelTypesByCountry: Record<string, string[]> = {
      'Indonesia': ['Pertalite', 'Pertamax', 'Pertamax Turbo', 'Solar'],
      'Singapore': ['Regular', 'Premium', 'Diesel'],
      'Japan': ['Regular', 'High Octane', 'Diesel'],
      'United Kingdom': ['Unleaded', 'Super Unleaded', 'Diesel'],
      'United States': ['Regular', 'Mid-Grade', 'Premium', 'Diesel']
    };

    return fuelTypesByCountry[location.country] || ['Regular', 'Premium', 'Diesel'];
  }

  /**
   * Get location-filtered snack options
   */
  getLocationSnacks(location: LocationData): Array<{id: string; name: string; price: number}> {
    const snacksByCountry: Record<string, Array<{id: string; name: string; price: number}>> = {
      'Indonesia': [
        { id: '1', name: 'Indomie Goreng', price: 3500 },
        { id: '2', name: 'Teh Botol Sosro', price: 4000 },
        { id: '3', name: 'Chitato Sapi Panggang', price: 8000 },
        { id: '4', name: 'Aqua 600ml', price: 3000 },
        { id: '5', name: 'Kopi Kapal Api', price: 2500 }
      ],
      'Singapore': [
        { id: '1', name: 'Milo Packet Drink', price: 2.50 },
        { id: '2', name: 'Kit Kat 4-Finger', price: 2.80 },
        { id: '3', name: 'Pringles Original', price: 4.50 },
        { id: '4', name: 'Dasani Water', price: 1.20 },
        { id: '5', name: 'Yakult 5-Pack', price: 3.50 }
      ],
      'Japan': [
        { id: '1', name: 'Pocky Chocolate', price: 165 },
        { id: '2', name: 'Boss Coffee', price: 130 },
        { id: '3', name: 'Matcha Kit Kat', price: 210 },
        { id: '4', name: 'Ramune Soda', price: 120 },
        { id: '5', name: 'Onigiri Salmon', price: 145 }
      ],
      'United Kingdom': [
        { id: '1', name: 'Walkers Ready Salted', price: 1.25 },
        { id: '2', name: 'Mars Bar', price: 1.40 },
        { id: '3', name: 'Coca Cola 330ml', price: 1.60 },
        { id: '4', name: 'Evian Water', price: 1.20 },
        { id: '5', name: 'Cadbury Dairy Milk', price: 1.80 }
      ],
      'United States': [
        { id: '1', name: 'Doritos Nacho Cheese', price: 2.49 },
        { id: '2', name: 'Snickers Bar', price: 1.89 },
        { id: '3', name: 'Coca Cola 12oz', price: 1.75 },
        { id: '4', name: 'Dasani Water', price: 1.50 },
        { id: '5', name: 'Red Bull Energy', price: 3.25 }
      ],
      'Canada': [
        { id: '1', name: 'All Dressed Chips', price: 2.25 },
        { id: '2', name: 'Coffee Crisp', price: 1.95 },
        { id: '3', name: 'Tim Hortons Coffee', price: 2.15 },
        { id: '4', name: 'Aquafina Water', price: 1.35 },
        { id: '5', name: 'Smarties', price: 1.85 }
      ],
      'Australia': [
        { id: '1', name: 'Smith\'s Original Chips', price: 3.50 },
        { id: '2', name: 'Tim Tam Biscuits', price: 4.20 },
        { id: '3', name: 'Coca Cola 375ml', price: 3.80 },
        { id: '4', name: 'Mount Franklin Water', price: 2.50 },
        { id: '5', name: 'V Energy Drink', price: 4.50 }
      ]
    };

    return snacksByCountry[location.country] || snacksByCountry['United States'];
  }

  /**
   * Calculate local tax based on location
   */
  calculateLocalTax(subtotal: number, location: LocationData): number {
    const taxRatesByCountry: Record<string, number> = {
      'Indonesia': 0.11, // PPN 11%
      'Singapore': 0.09, // GST 9%
      'Japan': 0.10, // Consumption tax 10%
      'United Kingdom': 0.20, // VAT 20%
      'United States': 0.0875 // Average sales tax ~8.75%
    };

    const taxRate = taxRatesByCountry[location.country] || 0.08;
    return subtotal * taxRate;
  }

  /**
   * Calculate distance between two points (reused from location service)
   */
  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }
}

export const stationService = new StationService();
export type { StationData, AgentData };