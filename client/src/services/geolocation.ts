// Geolocation and Currency Detection Service
import { toast } from "@/hooks/use-toast";

export interface LocationData {
  latitude: number;
  longitude: number;
  country: string;
  currency: string;
  countryCode: string;
  city?: string;
  address?: string;
}

// Currency mapping based on country codes
const CURRENCY_MAP: Record<string, string> = {
  // North America
  'US': 'USD',
  'CA': 'CAD',
  'MX': 'MXN',
  
  // Europe
  'DE': 'EUR', 'FR': 'EUR', 'IT': 'EUR', 'ES': 'EUR', 'NL': 'EUR',
  'BE': 'EUR', 'AT': 'EUR', 'PT': 'EUR', 'IE': 'EUR', 'FI': 'EUR',
  'GR': 'EUR', 'LU': 'EUR', 'MT': 'EUR', 'CY': 'EUR', 'SK': 'EUR',
  'SI': 'EUR', 'EE': 'EUR', 'LV': 'EUR', 'LT': 'EUR',
  'GB': 'GBP',
  'CH': 'CHF',
  'NO': 'NOK',
  'SE': 'SEK',
  'DK': 'DKK',
  'PL': 'PLN',
  'CZ': 'CZK',
  'HU': 'HUF',
  'RO': 'RON',
  'BG': 'BGN',
  'HR': 'HRK',
  'RS': 'RSD',
  'RU': 'RUB',
  'UA': 'UAH',
  'TR': 'TRY',
  
  // Asia-Pacific
  'JP': 'JPY',
  'CN': 'CNY',
  'KR': 'KRW',
  'IN': 'INR',
  'ID': 'IDR',
  'TH': 'THB',
  'VN': 'VND',
  'MY': 'MYR',
  'SG': 'SGD',
  'PH': 'PHP',
  'AU': 'AUD',
  'NZ': 'NZD',
  'HK': 'HKD',
  'TW': 'TWD',
  'BD': 'BDT',
  'PK': 'PKR',
  'LK': 'LKR',
  'MM': 'MMK',
  'KH': 'KHR',
  'LA': 'LAK',
  'MN': 'MNT',
  'KZ': 'KZT',
  'UZ': 'UZS',
  
  // Middle East & Africa
  'AE': 'AED',
  'SA': 'SAR',
  'QA': 'QAR',
  'KW': 'KWD',
  'BH': 'BHD',
  'OM': 'OMR',
  'IL': 'ILS',
  'EG': 'EGP',
  'ZA': 'ZAR',
  'NG': 'NGN',
  'KE': 'KES',
  'GH': 'GHS',
  'TZ': 'TZS',
  'UG': 'UGX',
  'MA': 'MAD',
  'TN': 'TND',
  'DZ': 'DZD',
  'ET': 'ETB',
  'AO': 'AOA',
  'MZ': 'MZN',
  'ZM': 'ZMW',
  'ZW': 'ZWL',
  'BW': 'BWP',
  'NA': 'NAD',
  
  // South America
  'BR': 'BRL',
  'AR': 'ARS',
  'CL': 'CLP',
  'CO': 'COP',
  'PE': 'PEN',
  'VE': 'VES',
  'UY': 'UYU',
  'PY': 'PYG',
  'BO': 'BOB',
  'EC': 'USD', // Ecuador uses USD
  'GY': 'GYD',
  'SR': 'SRD',
  
  // Caribbean & Central America
  'GT': 'GTQ',
  'CR': 'CRC',
  'PA': 'PAB',
  'NI': 'NIO',
  'HN': 'HNL',
  'SV': 'USD', // El Salvador uses USD
  'BZ': 'BZD',
  'JM': 'JMD',
  'TT': 'TTD',
  'BB': 'BBD',
  'BS': 'BSD',
  'DO': 'DOP',
  'CU': 'CUP',
  'HT': 'HTG',
};

class GeolocationService {
  private mapboxToken: string;

  constructor() {
    this.mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '';
    if (!this.mapboxToken) {
      console.warn('Mapbox token not found. Geolocation features may not work.');
    }
  }

  // Get user's current location using browser geolocation
  async getCurrentLocation(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          let message = 'Unable to retrieve location';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Location access denied by user';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'Location information unavailable';
              break;
            case error.TIMEOUT:
              message = 'Location request timed out';
              break;
          }
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // 5 minutes
        }
      );
    });
  }

  // Reverse geocoding using Mapbox to get country and currency
  async reverseGeocode(latitude: number, longitude: number): Promise<LocationData> {
    if (!this.mapboxToken) {
      throw new Error('Mapbox token not configured');
    }

    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?access_token=${this.mapboxToken}&types=country,region,place`
      );

      if (!response.ok) {
        throw new Error(`Mapbox API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.features || data.features.length === 0) {
        throw new Error('No location data found');
      }

      // Extract country information
      const countryFeature = data.features.find((f: any) => 
        f.place_type.includes('country')
      );
      
      const regionFeature = data.features.find((f: any) => 
        f.place_type.includes('region') || f.place_type.includes('place')
      );

      if (!countryFeature) {
        throw new Error('Country information not found');
      }

      const countryCode = countryFeature.properties.short_code?.toUpperCase() || 
                         countryFeature.properties.iso_3166_1_alpha_2?.toUpperCase();
      const country = countryFeature.text || countryFeature.place_name;
      const city = regionFeature?.text || undefined;
      
      // Determine currency based on country code
      const currency = CURRENCY_MAP[countryCode] || 'USD';

      return {
        latitude,
        longitude,
        country,
        currency,
        countryCode,
        city,
        address: data.features[0]?.place_name,
      };
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      throw error;
    }
  }

  // Get location and currency in one call
  async getLocationWithCurrency(): Promise<LocationData> {
    try {
      const coords = await this.getCurrentLocation();
      const locationData = await this.reverseGeocode(coords.latitude, coords.longitude);
      
      toast({
        title: "Location Detected",
        description: `${locationData.city ? locationData.city + ', ' : ''}${locationData.country} (${locationData.currency})`,
      });

      return locationData;
    } catch (error) {
      console.error('Location detection error:', error);
      
      // Fallback to default location (Jakarta, Indonesia)
      const fallbackLocation: LocationData = {
        latitude: -6.2088,
        longitude: 106.8456,
        country: 'Indonesia',
        currency: 'IDR',
        countryCode: 'ID',
        city: 'Jakarta',
        address: 'Jakarta, Indonesia',
      };

      toast({
        title: "Location Detection Failed",
        description: `Using default location: ${fallbackLocation.city}, ${fallbackLocation.country}`,
        variant: "destructive",
      });

      return fallbackLocation;
    }
  }

  // Get currency symbol for display
  getCurrencySymbol(currency: string): string {
    const symbols: Record<string, string> = {
      'USD': '$', 'EUR': '€', 'GBP': '£', 'JPY': '¥', 'CNY': '¥',
      'INR': '₹', 'IDR': 'Rp', 'KRW': '₩', 'AUD': 'A$', 'CAD': 'C$',
      'CHF': 'Fr', 'SEK': 'kr', 'NOK': 'kr', 'DKK': 'kr', 'PLN': 'zł',
      'CZK': 'Kč', 'HUF': 'Ft', 'RUB': '₽', 'BRL': 'R$', 'MXN': '$',
      'AED': 'د.إ', 'SAR': '﷼', 'TRY': '₺', 'THB': '฿', 'VND': '₫',
      'MYR': 'RM', 'SGD': 'S$', 'PHP': '₱', 'ZAR': 'R', 'NGN': '₦',
      'EGP': 'E£', 'ILS': '₪', 'QAR': 'ر.ق', 'KWD': 'د.ك', 'BHD': '.د.ب',
      'OMR': 'ر.ع.', 'JOD': 'د.ا', 'LBP': 'ل.ل', 'IRR': '﷼',
    };
    return symbols[currency] || currency;
  }

  // Format price with currency
  formatPrice(amount: number, currency: string): string {
    const symbol = this.getCurrencySymbol(currency);
    
    // Format with appropriate decimal places
    const decimals = ['JPY', 'KRW', 'VND', 'IDR'].includes(currency) ? 0 : 2;
    
    return `${symbol}${amount.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  }
}

export const geolocationService = new GeolocationService();