/**
 * Enhanced Location Service with GPS + Mapbox Integration
 * Implements proper location detection, reverse geocoding, and region-specific data fetching
 */

interface LocationData {
  latitude: number;
  longitude: number;
  country: string;
  city: string;
  address: string;
  currency: string;
  currencySymbol: string;
  countryCode: string;
}

interface MapboxResponse {
  features: {
    place_name: string;
    context: Array<{
      id: string;
      text: string;
      short_code?: string;
    }>;
    center: [number, number];
  }[];
}

class LocationService {
  private currentLocation: LocationData | null = null;
  private locationUpdateCallbacks: Array<(location: LocationData) => void> = [];

  /**
   * Get current user location with enhanced GPS + reverse geocoding
   */
  async getCurrentLocation(): Promise<LocationData> {
    try {
      // Get GPS coordinates
      const position = await this.getGPSPosition();
      const { latitude, longitude } = position.coords;

      // Use Mapbox reverse geocoding for accurate location data
      const locationData = await this.reverseGeocode(latitude, longitude);
      
      this.currentLocation = locationData;
      this.notifyLocationUpdate(locationData);
      
      return locationData;
    } catch (error) {
      console.error('Location detection failed:', error);
      // Fallback to default location
      const defaultLocation = this.getDefaultLocation();
      this.currentLocation = defaultLocation;
      return defaultLocation;
    }
  }

  /**
   * Manual location change with reverse geocoding
   */
  async setLocationByCoordinates(latitude: number, longitude: number): Promise<LocationData> {
    try {
      const locationData = await this.reverseGeocode(latitude, longitude);
      this.currentLocation = locationData;
      this.notifyLocationUpdate(locationData);
      return locationData;
    } catch (error) {
      throw new Error('Failed to set location: ' + (error as Error).message);
    }
  }

  /**
   * Set location by country selection
   */
  async setLocationByCountry(country: string): Promise<LocationData> {
    const countryCoords = this.getCountryCoordinates(country);
    return this.setLocationByCoordinates(countryCoords.latitude, countryCoords.longitude);
  }

  /**
   * Reverse geocoding using Mapbox API
   */
  private async reverseGeocode(latitude: number, longitude: number): Promise<LocationData> {
    if (!import.meta.env.VITE_MAPBOX_PUBLIC_KEY) {
      console.warn('Mapbox API key not found, using coordinate-based detection');
      return this.getLocationByCoordinates(latitude, longitude);
    }

    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?access_token=${import.meta.env.VITE_MAPBOX_PUBLIC_KEY}&types=country,region,place`
      );

      if (!response.ok) {
        throw new Error('Mapbox geocoding failed');
      }

      const data: MapboxResponse = await response.json();
      
      if (data.features.length === 0) {
        throw new Error('No location found');
      }

      const feature = data.features[0];
      const context = feature.context || [];
      
      // Extract country and region from context
      const countryData = context.find(ctx => ctx.id.startsWith('country'));
      const regionData = context.find(ctx => ctx.id.startsWith('region') || ctx.id.startsWith('place'));
      
      const country = countryData?.text || 'Unknown';
      const city = regionData?.text || 'Unknown';
      const countryCode = countryData?.short_code?.toUpperCase() || 'US';
      
      return {
        latitude,
        longitude,
        country,
        city,
        address: feature.place_name,
        countryCode,
        ...this.getCurrencyByCountryCode(countryCode)
      };
    } catch (error) {
      console.error('Mapbox reverse geocoding failed:', error);
      // Fallback to coordinate-based detection
      return this.getLocationByCoordinates(latitude, longitude);
    }
  }

  /**
   * Get GPS position with proper error handling
   */
  private getGPSPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 5 * 60 * 1000 // 5 minutes cache
        }
      );
    });
  }

  /**
   * Fallback location detection based on coordinates
   */
  private getLocationByCoordinates(latitude: number, longitude: number): LocationData {
    // Enhanced coordinate-based detection
    let country = 'United States';
    let city = 'New York';
    let countryCode = 'US';

    // Indonesia
    if (latitude >= -11 && latitude <= 6 && longitude >= 95 && longitude <= 141) {
      country = 'Indonesia';
      city = latitude >= -6.5 && latitude <= -6 && longitude >= 106.5 && longitude <= 107 ? 'Jakarta' : 'Indonesia';
      countryCode = 'ID';
    }
    // Singapore
    else if (latitude >= 1.2 && latitude <= 1.5 && longitude >= 103.6 && longitude <= 104.0) {
      country = 'Singapore';
      city = 'Singapore';
      countryCode = 'SG';
    }
    // Japan
    else if (latitude >= 24 && latitude <= 46 && longitude >= 123 && longitude <= 146) {
      country = 'Japan';
      city = 'Tokyo';
      countryCode = 'JP';
    }
    // UK
    else if (latitude >= 49.9 && latitude <= 60.9 && longitude >= -8.2 && longitude <= 1.8) {
      country = 'United Kingdom';
      city = 'London';
      countryCode = 'GB';
    }
    // USA
    else if (latitude >= 25 && latitude <= 49 && longitude >= -125 && longitude <= -66) {
      country = 'United States';
      city = 'New York';
      countryCode = 'US';
    }

    return {
      latitude,
      longitude,
      country,
      city,
      countryCode,
      address: `${city}, ${country}`,
      ...this.getCurrencyByCountryCode(countryCode)
    };
  }

  /**
   * Get default coordinates for countries
   */
  private getCountryCoordinates(country: string): { latitude: number; longitude: number } {
    const coordinates: Record<string, { latitude: number; longitude: number }> = {
      'Indonesia': { latitude: -6.2088, longitude: 106.8456 }, // Jakarta
      'Singapore': { latitude: 1.3521, longitude: 103.8198 },
      'Japan': { latitude: 35.6762, longitude: 139.6503 }, // Tokyo
      'United Kingdom': { latitude: 51.5074, longitude: -0.1278 }, // London
      'UK': { latitude: 51.5074, longitude: -0.1278 },
      'United States': { latitude: 40.7128, longitude: -74.0060 }, // New York
      'USA': { latitude: 40.7128, longitude: -74.0060 },
    };

    return coordinates[country] || coordinates['United States'];
  }

  /**
   * Get currency information by country code
   */
  private getCurrencyByCountryCode(countryCode: string): { currency: string; currencySymbol: string } {
    const currencies: Record<string, { currency: string; currencySymbol: string }> = {
      'ID': { currency: 'IDR', currencySymbol: 'Rp' },
      'SG': { currency: 'SGD', currencySymbol: 'S$' },
      'JP': { currency: 'JPY', currencySymbol: '¥' },
      'GB': { currency: 'GBP', currencySymbol: '£' },
      'US': { currency: 'USD', currencySymbol: '$' },
      'AU': { currency: 'AUD', currencySymbol: 'A$' },
      'CA': { currency: 'CAD', currencySymbol: 'C$' },
      'EU': { currency: 'EUR', currencySymbol: '€' },
      'DE': { currency: 'EUR', currencySymbol: '€' },
      'FR': { currency: 'EUR', currencySymbol: '€' },
    };

    return currencies[countryCode] || currencies['US'];
  }

  /**
   * Get default fallback location
   */
  private getDefaultLocation(): LocationData {
    return {
      latitude: -6.2088,
      longitude: 106.8456,
      country: 'Indonesia',
      city: 'Jakarta',
      countryCode: 'ID',
      address: 'Jakarta, Indonesia',
      currency: 'IDR',
      currencySymbol: 'Rp'
    };
  }

  /**
   * Subscribe to location updates
   */
  onLocationUpdate(callback: (location: LocationData) => void): () => void {
    this.locationUpdateCallbacks.push(callback);
    return () => {
      const index = this.locationUpdateCallbacks.indexOf(callback);
      if (index > -1) {
        this.locationUpdateCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Notify all subscribers of location changes
   */
  private notifyLocationUpdate(location: LocationData): void {
    this.locationUpdateCallbacks.forEach(callback => callback(location));
  }

  /**
   * Get currently stored location
   */
  getCurrentStoredLocation(): LocationData | null {
    return this.currentLocation;
  }

  /**
   * Calculate distance between two points
   */
  calculateDistance(
    lat1: number, 
    lng1: number, 
    lat2: number, 
    lng2: number
  ): number {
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

export const locationService = new LocationService();
export type { LocationData };