import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/contexts/ThemeContext";
import { BellIcon, MicIcon, SlidersHorizontalIcon, MapPinIcon, LocateIcon, SunIcon, MoonIcon } from "lucide-react";
import logoImage from "@assets/Layer_1_1754633941631.png";
import agentImage from "@assets/ChatGPT_Image_Aug_8__2025__01_48_01_PM-removebg-preview_1754635747236.png";
import homeIcon from "@assets/Frame 43 (1)_1754636494307.png";
import myOrdersIcon from "@assets/Frame 44 (1)_1754636494307.png";
import trackOrderIcon from "@assets/Frame 45 (1)_1754636494306.png";
import settingsIcon from "@assets/Frame 46 (1)_1754636494294.png";
import searchIcon from "@assets/iconamoon_search_1754636853108.png";
import fuelStationImage from "@assets/stack (1)_1754654301894.png";
import priceIcon from "@assets/solar_tag-price-bold_1754653793639.png";
import locationIcon from "@assets/ic-mingcute_location-fill_1754653814484.png";
import starIcon from "@assets/line-md_star-filled_1754653796856.png";
import { fuelStationsAPI, ordersAPI } from "@/lib/api";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface FuelStation {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  phone?: string;
  fuelTypes: string[];
  amenities: string[];
  rating: number;
  reviewCount: number;
  pricePerLiter: Record<string, number> | number;
  currency: string;
  imageUrl?: string;
  distance?: number;
  price?: number;
  brand?: string;
}

interface SearchResult {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distance?: number;
}

interface LocationSuggestion {
  id: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  currency: string;
}

interface Order {
  id: string;
  stationName: string;
  fuelType: string;
  quantity: number;
  totalPrice: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'in_progress' | 'delivered' | 'completed';
  createdAt: Date;
  deliveryAddress: string;
}

interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
}

export const NewHome = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("Home");
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [mapboxKey, setMapboxKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [realFuelStations, setRealFuelStations] = useState<FuelStation[]>([]);
  const [animatedAgents, setAnimatedAgents] = useState<Array<{id: string, x: number, y: number, message: string, country: string, showBubble: boolean}>>([]);
  const [currentCountry, setCurrentCountry] = useState('Indonesia');
  const [mapStyle, setMapStyle] = useState('mapbox://styles/mapbox/streets-v11');
  const [showMapControls, setShowMapControls] = useState(true);
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationSuggestion | null>(null);
  const [currentCurrency, setCurrentCurrency] = useState('IDR');
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [filteredFuelStations, setFilteredFuelStations] = useState<FuelStation[]>([]);
  const { isDarkMode, toggleDarkMode } = useTheme();

  useEffect(() => {
    // Fetch real Mapbox configuration from server
    const fetchMapboxConfig = async () => {
      try {
        const response = await fetch('/api/config/mapbox');
        const data = await response.json();
        if (data.success && data.data.mapboxPublicKey) {
          console.log('🗺️ Real Mapbox key loaded!');
          setMapboxKey(data.data.mapboxPublicKey);
        } else {
          console.error('❌ Mapbox key not available from server');
        }
      } catch (error) {
        console.error('❌ Failed to fetch Mapbox config:', error);
      }
    };

    fetchMapboxConfig();
  }, []);

  useEffect(() => {
    if (!mapboxKey) {
      console.log('🔴 Waiting for Mapbox key...');
      return;
    }

    console.log('🟢 Mapbox key available, initializing location...');
    
    // Get user location
    if (navigator.geolocation) {
      console.log('📍 Getting user location...');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          console.log(`🌍 User location: ${latitude}, ${longitude}`);
          setUserLocation({ lat: latitude, lng: longitude });
          initializeMap(latitude, longitude);
        },
        (error) => {
          console.log('⚠️ Location access denied:', error);
          console.log('🏙️ Using default location: New York City');
          // Default to New York City
          setUserLocation({ lat: 40.7128, lng: -74.006 });
          initializeMap(40.7128, -74.006);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    } else {
      console.log('🏙️ Geolocation not supported, using default location');
      setUserLocation({ lat: 40.7128, lng: -74.006 });
      initializeMap(40.7128, -74.006);
    }
  }, [mapboxKey]);

  const initializeMap = (latitude: number, longitude: number) => {
    if (!mapContainer.current || !mapboxKey) {
      console.log('❌ Map initialization failed: missing container or key');
      return;
    }
    
    console.log(`🗺️ Initializing map at ${latitude}, ${longitude}`);
    mapboxgl.accessToken = mapboxKey;
    
    try {
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: mapStyle,
        center: [longitude, latitude],
        zoom: 13,
        pitch: 0,
        bearing: 0
      });

      // Add click event to search at clicked location
      map.current.on('click', (e) => {
        const { lng, lat } = e.lngLat;
        console.log(`🗺️ Map clicked at: ${lat}, ${lng}`);
        searchFuelStations('fuel stations near here', { lat, lng });
        
        // Add temporary marker at clicked location
        const tempMarker = document.createElement('div');
        tempMarker.className = 'w-6 h-6 bg-blue-500 rounded-full border-2 border-white shadow-lg animate-ping';
        
        const marker = new mapboxgl.Marker(tempMarker)
          .setLngLat([lng, lat])
          .addTo(map.current!);
          
        // Remove temp marker after 3 seconds
        setTimeout(() => {
          marker.remove();
        }, 3000);
      });

      // Add hover cursor change
      map.current.on('mouseenter', () => {
        map.current!.getCanvas().style.cursor = 'crosshair';
      });
      
      map.current.on('mouseleave', () => {
        map.current!.getCanvas().style.cursor = '';
      });

      // Add navigation control
      map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
      
      // Add geolocate control
      map.current.addControl(
        new mapboxgl.GeolocateControl({
          positionOptions: {
            enableHighAccuracy: true
          },
          trackUserLocation: true,
          showUserHeading: true
        }),
        'bottom-right'
      );

      // Initialize with empty array - markers will be added by search
      const initialStations: FuelStation[] = [];
      initialStations.forEach((station: FuelStation) => {
        // Create marker element
        const markerEl = document.createElement('div');
        markerEl.className = 'w-6 h-6 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center border-2 border-white shadow-md cursor-pointer hover:from-red-600 hover:to-red-700 hover:scale-110 transition-all duration-200';
        markerEl.innerHTML = '⛽';
        markerEl.style.fontSize = '12px';
        markerEl.style.color = 'white';
        markerEl.style.display = 'flex';
        markerEl.style.alignItems = 'center';
        markerEl.style.justifyContent = 'center';
        markerEl.style.fontWeight = 'bold';
        
        markerEl.addEventListener('click', () => {
          handleStationSelect(station.id);
        });

        new mapboxgl.Marker(markerEl)
          .setLngLat([station.longitude, station.latitude])
          .addTo(map.current!);
      });

      // Add enhanced user location marker
      if (userLocation) {
        const userMarkerEl = document.createElement('div');
        userMarkerEl.className = 'relative w-8 h-8';
        userMarkerEl.innerHTML = `
          <div class="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-75"></div>
          <div class="relative w-full h-full bg-blue-600 rounded-full border-3 border-white shadow-lg flex items-center justify-center">
            <div class="w-2 h-2 bg-white rounded-full"></div>
          </div>
        `;
        
        new mapboxgl.Marker(userMarkerEl)
          .setLngLat([userLocation.lng, userLocation.lat])
          .setPopup(new mapboxgl.Popup({ offset: 15 }).setHTML(`
            <div class="p-2 text-center">
              <div class="text-sm font-bold text-blue-600">📍 Your Location</div>
              <div class="text-xs text-gray-500">Lat: ${userLocation.lat.toFixed(4)}</div>
              <div class="text-xs text-gray-500">Lng: ${userLocation.lng.toFixed(4)}</div>
              <button onclick="navigator.geolocation.getCurrentPosition(pos => window.open('https://www.google.com/maps/@' + pos.coords.latitude + ',' + pos.coords.longitude + ',15z', '_blank'))" class="mt-2 bg-blue-500 text-white px-2 py-1 rounded text-xs hover:bg-blue-600">🌍 Open in Maps</button>
            </div>
          `))
          .addTo(map.current!);
      }

      // Force map to show
      setTimeout(() => {
        setShowMap(true);
        console.log('🎯 Map state set to visible');
      }, 100);
      console.log('✅ Map initialized successfully!');
    } catch (error) {
      console.error('❌ Error initializing map:', error);
      // Show fallback message if map fails
      setShowMap(false);
    }
  };

  useEffect(() => {
    return () => {
      try {
        if (map.current && typeof map.current.remove === 'function') {
          map.current.remove();
          map.current = null;
        }
      } catch (error) {
        console.warn('Map cleanup error:', error);
      }
    };
  }, []);

  // Enhanced search with mock data fallback for global compatibility
  const searchFuelStations = async (query: string, center?: {lat: number, lng: number}) => {
    console.log(`🔍 Starting enhanced global search for: "${query}" at location:`, center);
    if (!mapboxKey) {
      console.log('❌ Search stopped: no mapbox key');
      return;
    }
    
    setIsSearching(true);
    
    // Detect country from coordinates for localization
    const country = await detectCountryFromLocation(center);
    setCurrentCountry(country);
    
    try {
      const proximity = center ? `${center.lng},${center.lat}` : '';
      
      // Enhanced search strategies with broader approach
      const searchStrategies = [
        { term: 'gas station', types: 'poi' },
        { term: 'petrol station', types: 'poi' },
        { term: 'fuel station', types: 'poi' },
        { term: 'shell', types: 'poi' },
        { term: 'exxon', types: 'poi' },
        { term: 'bp', types: 'poi' },
        { term: 'chevron', types: 'poi' },
        { term: 'mobil', types: 'poi' },
        // Broader searches
        { term: 'fuel', types: 'address,poi' },
        { term: 'station', types: 'address,poi' }
      ];
      
      let allResults: any[] = [];
      
      for (const strategy of searchStrategies) {
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(strategy.term)}.json?access_token=${mapboxKey}&types=${strategy.types}&proximity=${proximity}&limit=10`;
        
        console.log(`🌐 Trying: "${strategy.term}" (${strategy.types})`);
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.features && data.features.length > 0) {
          // Filter for ACTUAL fuel stations (POI only, exclude street addresses)
          const actualFuelStations = data.features.filter((feature: any) => {
            const text = (feature.text + ' ' + feature.place_name).toLowerCase();
            const isActualStation = (
              // Must be POI type (not address)
              feature.properties?.category?.includes('gas_station') ||
              feature.properties?.category?.includes('fuel') ||
              // Brand names (these are usually real stations)
              (/\b(shell|bp|exxon|chevron|mobil|total|esso|pertamina|spbu)\b/.test(text) && 
               !text.includes('street') && !text.includes('road') && !text.includes('avenue') && 
               !text.includes('lane') && !text.includes('close') && !text.includes('drive')) ||
              // Gas/petrol station in name (but not street names)
              (text.includes('gas station') || text.includes('petrol station') || text.includes('fuel station')) &&
              !text.includes('street') && !text.includes('road') && !text.includes('avenue') &&
              !text.includes('lane') && !text.includes('close') && !text.includes('drive')
            );
            
            // Exclude obvious street names
            const isStreetName = /\b(street|road|avenue|lane|close|drive|way|boulevard|plaza)\b/i.test(text);
            
            return isActualStation && !isStreetName;
          });
          
          if (actualFuelStations.length > 0) {
            console.log(`✅ Found ${actualFuelStations.length} ACTUAL fuel stations for "${strategy.term}"`);
            allResults.push(...actualFuelStations);
          }
        }
      }
      
      // Remove duplicates
      const uniqueResults = allResults.filter((item, index, arr) => 
        arr.findIndex(t => t.id === item.id || 
          (Math.abs(t.center[0] - item.center[0]) < 0.001 && Math.abs(t.center[1] - item.center[1]) < 0.001)
        ) === index
      ).slice(0, 15);
      
      console.log(`📡 Mapbox results found: ${uniqueResults.length}`);
      
      // If no real fuel stations found, create realistic mock data based on location
      if (uniqueResults.length === 0 && center) {
        console.log('🎭 No real fuel stations found - Creating realistic mock stations for your area');
        uniqueResults.push(...generateMockFuelStations(center, country));
      }
      
      console.log(`📊 Final results: ${uniqueResults.length} fuel stations`);
      
      if (uniqueResults.length > 0) {
        console.log(`✅ Processing ${uniqueResults.length} fuel stations`);
        const stations = uniqueResults.map((feature: any, index: number) => ({
          id: feature.id || `station-${index}`,
          name: feature.text || feature.place_name,
          address: feature.place_name,
          latitude: feature.center[1],
          longitude: feature.center[0],
          distance: center ? calculateDistance(center.lat, center.lng, feature.center[1], feature.center[0]) : 0
        }));
        
        // Sort by distance if we have center location
        if (center) {
          stations.sort((a, b) => a.distance - b.distance);
        }
        
        setSearchResults(stations);
        console.log('🗂️ Processed stations:', stations);
        
        // Convert to fuel stations format
        const fuelStations: FuelStation[] = stations.map((station: SearchResult, index: number) => ({
          id: station.id,
          name: station.name,
          address: station.address,
          city: 'Unknown',
          country: currentCountry,
          countryCode: 'ID',
          latitude: station.latitude,
          longitude: station.longitude,
          fuelTypes: ['Regular', 'Premium', 'Diesel'],
          amenities: ['24/7', 'ATM', 'Shop'],
          rating: 4.0 + Math.random() * 1,
          reviewCount: Math.floor(Math.random() * 50) + 10,
          pricePerLiter: { regular: 35.50 + Math.random() * 5 },
          currency: currentCountry === 'Indonesia' ? 'IDR' : 'USD',
          distance: station.distance || 0,
          price: 35.50 + Math.random() * 5,
          brand: extractBrand(station.name)
        }));
        
        console.log(`🏪 Setting ${fuelStations.length} fuel stations in state`);
        setRealFuelStations(fuelStations);
        setFilteredFuelStations(fuelStations); // Initialize filtered stations
        
        // Create animated agents when stations are found
        createAnimatedAgents(fuelStations.length, center, country);
        
        // Add markers to map
        if (map.current) {
          console.log('📍 Adding markers to map...');
          // Clear existing markers
          const existingMarkers = document.querySelectorAll('.fuel-marker');
          console.log(`🧹 Removing ${existingMarkers.length} existing markers`);
          existingMarkers.forEach(marker => marker.remove());
          
          // Add new markers
          fuelStations.forEach((station: FuelStation, index: number) => {
            console.log(`📌 Adding marker ${index + 1} for: ${station.name}`);
            const markerEl = document.createElement('div');
            markerEl.className = 'fuel-marker w-6 h-6 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center border-2 border-white shadow-md cursor-pointer hover:from-red-600 hover:to-red-700 hover:scale-110 transition-all duration-200';
            markerEl.innerHTML = '⛽';
            markerEl.style.fontSize = '12px';
            markerEl.style.color = 'white';
            markerEl.style.display = 'flex';
            markerEl.style.alignItems = 'center';
            markerEl.style.justifyContent = 'center';
            markerEl.style.fontWeight = 'bold';
            
            markerEl.addEventListener('click', () => {
              handleStationSelect(station.id);
            });

            new mapboxgl.Marker(markerEl)
              .setLngLat([station.longitude, station.latitude])
              .setPopup(new mapboxgl.Popup({ 
                offset: 25,
                closeButton: true,
                closeOnClick: false
              }).setHTML(`
                <div class="p-3 min-w-64">
                  <div class="flex items-center mb-2">
                    <div class="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                    <h3 class="font-bold text-gray-900">${station.name}</h3>
                  </div>
                  <p class="text-sm text-gray-600 mb-2">${station.address}</p>
                  <div class="grid grid-cols-2 gap-2 mb-3">
                    <div class="text-center p-2 bg-green-50 rounded">
                      <div class="text-lg font-bold text-green-600">$${station.price.toFixed(2)}</div>
                      <div class="text-xs text-gray-500">per gallon</div>
                    </div>
                    <div class="text-center p-2 bg-yellow-50 rounded">
                      <div class="text-lg font-bold text-yellow-600">⭐ ${station.rating.toFixed(1)}</div>
                      <div class="text-xs text-gray-500">${station.reviews} reviews</div>
                    </div>
                  </div>
                  <div class="flex space-x-2">
                    <button onclick="navigator.geolocation.getCurrentPosition(pos => window.open('https://www.google.com/maps/dir/' + pos.coords.latitude + ',' + pos.coords.longitude + '/${station.latitude},${station.longitude}', '_blank'))" class="flex-1 bg-blue-500 text-white px-3 py-2 rounded text-sm font-medium hover:bg-blue-600">🗺️ Directions</button>
                    <button onclick="window.location.href='/station-details'" class="flex-1 bg-gray-500 text-white px-3 py-2 rounded text-sm font-medium hover:bg-gray-600">ℹ️ Info</button>
                  </div>
                </div>
              `))
              .addTo(map.current!);
          });
          console.log(`✅ Successfully added ${fuelStations.length} markers to map`);
        } else {
          console.log('❌ Cannot add markers: map not initialized');
        }
      } else {
        console.log('⚠️ No fuel stations found in response');
        setRealFuelStations([]);
      }
    } catch (error) {
      console.error('❌ Search error:', error);
      setRealFuelStations([]);
    } finally {
      setIsSearching(false);
      console.log('🏁 Search completed');
    }
  };
  
  // Detect country from coordinates
  const detectCountryFromLocation = async (center?: {lat: number, lng: number}): Promise<string> => {
    if (!center || !mapboxKey) return 'Unknown';
    
    try {
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${center.lng},${center.lat}.json?access_token=${mapboxKey}&types=country`;
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        return data.features[0].text || 'Unknown';
      }
    } catch (error) {
      console.log('Country detection failed:', error);
    }
    
    return 'Unknown';
  };
  
  // Check if coordinates are likely on land (not in ocean/sea)
  const isOnLand = (lat: number, lng: number, country: string): boolean => {
    // Define rough land boundaries for major countries/regions
    const landBoundaries = {
      'United States': {
        // Continental US rough bounds (avoid Atlantic, Pacific, Gulf)
        minLat: 25.0, maxLat: 49.0,
        minLng: -125.0, maxLng: -66.0,
        // Avoid major water bodies
        avoidZones: [
          { name: 'Atlantic Coast', minLat: 25, maxLat: 45, minLng: -80, maxLng: -66 },
          { name: 'Great Lakes', minLat: 41, maxLat: 49, minLng: -93, maxLng: -76 }
        ]
      },
      'Indonesia': {
        // Indonesia archipelago - major islands
        minLat: -11.0, maxLat: 6.0,
        minLng: 95.0, maxLng: 141.0,
        // Focus on main islands (Java, Sumatra, etc)
        safeZones: [
          { name: 'Java', minLat: -8.8, maxLat: -5.9, minLng: 105.0, maxLng: 114.0 },
          { name: 'Sumatra', minLat: -5.9, maxLat: 5.9, minLng: 95.0, maxLng: 106.0 }
        ]
      },
      'Singapore': {
        // Small island nation - tight bounds
        minLat: 1.16, maxLat: 1.48,
        minLng: 103.6, maxLng: 104.1
      },
      'United Kingdom': {
        // UK main islands
        minLat: 49.8, maxLat: 60.9,
        minLng: -8.2, maxLng: 1.8
      },
      'Japan': {
        // Japan main islands
        minLat: 30.0, maxLat: 46.0,
        minLng: 129.0, maxLng: 146.0
      }
    };

    const bounds = landBoundaries[country as keyof typeof landBoundaries];
    if (!bounds) return true; // Unknown country, assume valid

    // Check basic bounds
    if (lat < bounds.minLat || lat > bounds.maxLat || lng < bounds.minLng || lng > bounds.maxLng) {
      return false;
    }

    // Special handling for Indonesia - check safe zones
    if (country === 'Indonesia' && bounds.safeZones) {
      return bounds.safeZones.some(zone => 
        lat >= zone.minLat && lat <= zone.maxLat && 
        lng >= zone.minLng && lng <= zone.maxLng
      );
    }

    // Check avoid zones (like Atlantic coast for US)
    if (bounds.avoidZones) {
      const inAvoidZone = bounds.avoidZones.some(zone => 
        lat >= zone.minLat && lat <= zone.maxLat && 
        lng >= zone.minLng && lng <= zone.maxLng
      );
      if (inAvoidZone) return false;
    }

    return true;
  };

  // Generate realistic mock fuel stations when Mapbox has no data (only on land)
  const generateMockFuelStations = (center: {lat: number, lng: number}, country: string): any[] => {
    const localBrands = {
      'Indonesia': ['Shell', 'Pertamina', 'BP', 'Total', 'Vivo', 'SPBU'],
      'United States': ['Shell', 'Exxon', 'Chevron', 'BP', 'Mobil', '76'],
      'United Kingdom': ['Shell', 'BP', 'Esso', 'Tesco', 'Sainsbury\'s', 'ASDA'],
      'Australia': ['Shell', 'BP', 'Caltex', '7-Eleven', 'United', 'Puma'],
      'Singapore': ['Shell', 'Esso', 'Caltex', 'SPC', 'Petron'],
      'Brazil': ['Petrobras', 'Ipiranga', 'Raízen', 'Shell', 'BR Distribuidora', 'Ale'],
      'Canada': ['Shell', 'Petro-Canada', 'Esso', 'Husky', 'Canadian Tire'],
      'Germany': ['Shell', 'Aral', 'Total', 'Esso', 'OMV', 'Jet'],
      'France': ['Total', 'Shell', 'Esso', 'BP', 'Carrefour', 'Intermarché'],
      'Spain': ['Repsol', 'Cepsa', 'BP', 'Shell', 'Galp'],
      'Italy': ['Eni', 'Esso', 'Shell', 'Total', 'Q8'],
      'Netherlands': ['Shell', 'BP', 'Total', 'Esso', 'Texaco'],
      'India': ['IOCL', 'BPCL', 'HPCL', 'Shell', 'Reliance'],
      'China': ['Sinopec', 'PetroChina', 'Shell', 'BP', 'Total'],
      'South Korea': ['SK Energy', 'GS Caltex', 'S-Oil', 'Shell'],
      'Mexico': ['Pemex', 'Shell', 'BP', 'Total', 'Mobil'],
      'Thailand': ['PTT', 'Bangchak', 'Shell', 'Esso', 'Caltex'],
      'Philippines': ['Shell', 'Petron', 'Caltex', 'Total', 'Phoenix'],
      'Malaysia': ['Petronas', 'Shell', 'Caltex', 'Esso', 'BHP'],
      'default': ['Shell', 'BP', 'Exxon', 'Total', 'Chevron', 'Local Station']
    };
    
    const brands = localBrands[country as keyof typeof localBrands] || localBrands.default;
    const mockStations = [];
    
    for (let i = 0; i < 8; i++) {
      let lat, lng, attempts = 0;
      
      // Keep trying until we get coordinates on land (max 10 attempts)
      do {
        const angle = (i * 45 + Math.random() * 30) * Math.PI / 180; // Add randomness
        const distance = 0.005 + Math.random() * 0.025; // Smaller radius: 0.5-3km
        
        // For land-focused generation, prefer inland directions
        const landBias = country === 'United States' ? -0.01 : 0; // Bias west for US (away from Atlantic)
        
        lat = center.lat + Math.cos(angle) * distance;
        lng = center.lng + Math.sin(angle) * distance + landBias;
        
        attempts++;
      } while (!isOnLand(lat, lng, country) && attempts < 10);
      
      // If still not on land after 10 attempts, use center location with small offset
      if (!isOnLand(lat, lng, country)) {
        console.log(`⚠️ Station ${i} placed near center due to land constraints`);
        lat = center.lat + (Math.random() - 0.5) * 0.005;
        lng = center.lng + (Math.random() - 0.5) * 0.005;
      }
      
      const brand = brands[i % brands.length];
      const areaNames = {
        'Indonesia': ['Bandung Utara', 'Cibiru', 'Dago', 'Pasteur', 'Cihampelas', 'Buah Batu'],
        'Singapore': ['Orchard', 'Marina Bay', 'Sentosa', 'Jurong', 'Tampines', 'Woodlands'],
        'Japan': ['Shibuya', 'Shinjuku', 'Ginza', 'Harajuku', 'Akihabara', 'Roppongi'],
        'United Kingdom': ['Westminster', 'Camden', 'Greenwich', 'Kensington', 'Shoreditch', 'Canary Wharf'],
        'default': ['Downtown', 'City Center', 'North District', 'South District', 'East District', 'West District']
      };
      const areas = areaNames[country as keyof typeof areaNames] || areaNames.default;
      
      mockStations.push({
        id: `mock-station-${i}`,
        text: `${brand} Station`,
        place_name: `${brand} - ${areas[i % areas.length]}, ${country}`,
        center: [lng, lat]
      });
      
      console.log(`🏝️ Station ${i}: ${brand} placed on land at ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    }
    
    return mockStations;
  };
  
  // Create Animated Agents distributed across the map
  const createAnimatedAgents = (stationCount: number, location?: {lat: number, lng: number}, country?: string) => {
    const messages = {
      found: [`Found ${stationCount} stations! ⛽`, 'Let me help you choose!', 'Best prices ahead!', 'Fuel Agent ready!', 'Great options nearby!', 'Quality fuel ahead!'],
      searching: ['Searching...', 'Finding stations...', 'Please wait...', 'Looking for fuel...', 'Scanning area...']
    };
    
    const agentMessages = stationCount > 0 ? messages.found : messages.searching;
    
    // Create 8-12 agents distributed across the map area
    const agentCount = Math.min(stationCount > 0 ? 10 : 6, 12);
    const newAgents = [];
    
    for (let i = 0; i < agentCount; i++) {
      // Distribute agents evenly across the entire map area
      const row = Math.floor(i / 4); // 4 agents per row
      const col = i % 4;
      
      // Calculate positions to stay within mapbox bounds
      const x = 15 + (col * 18) + Math.random() * 10; // 15% to 85% width, 4 columns
      const y = 15 + (row * 20) + Math.random() * 10; // 15% to 85% height, multiple rows
      
      newAgents.push({
        id: `agent-${i}`,
        x: Math.min(x, 85), // Keep within bounds
        y: Math.min(y, 85), // Keep within bounds
        message: agentMessages[i % agentMessages.length],
        country: country || 'default',
        showBubble: false // Initially hidden
      });
    }
    
    setAnimatedAgents(newAgents);
    
    // Auto-hide agents after 8 seconds
    setTimeout(() => {
      setAnimatedAgents([]);
    }, 8000);
  };
  
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };
  
  const extractBrand = (name: string) => {
    const brands = ['Shell', 'Exxon', 'Chevron', 'BP', 'Mobil', 'Texaco', 'Sunoco', '76'];
    for (const brand of brands) {
      if (name.toLowerCase().includes(brand.toLowerCase())) {
        return brand;
      }
    }
    return 'Independent';
  };

  const generateRealisticPrices = (currency: string) => {
    const basePrices = {
      'USD': { regular: 3.45, premium: 3.75, diesel: 3.25 },
      'CAD': { regular: 1.55, premium: 1.75, diesel: 1.45 },
      'GBP': { regular: 1.42, premium: 1.52, diesel: 1.38 },
      'EUR': { regular: 1.68, premium: 1.78, diesel: 1.58 },
      'SGD': { regular: 2.85, premium: 3.05, diesel: 2.75 },
      'JPY': { regular: 165, premium: 175, diesel: 155 },
      'IDR': { regular: 10500, premium: 11200, diesel: 9800 },
      'AUD': { regular: 1.95, premium: 2.15, diesel: 1.85 }
    };
    
    const prices = basePrices[currency] || basePrices['USD'];
    
    // Add small random variation
    return {
      regular: prices.regular + (Math.random() - 0.5) * 0.2,
      premium: prices.premium + (Math.random() - 0.5) * 0.2,
      diesel: prices.diesel + (Math.random() - 0.5) * 0.2
    };
  };
  
  const handleSearch = async () => {
    if (searchQuery.trim()) {
      await searchFuelStations(searchQuery, userLocation || undefined);
    }
  };
  
  // Currency mapping based on country
  const getCurrencyByCountry = (country: string): string => {
    const currencyMap: Record<string, string> = {
      'United States': 'USD',
      'Canada': 'CAD',
      'United Kingdom': 'GBP',
      'Germany': 'EUR',
      'France': 'EUR',
      'Japan': 'JPY',
      'China': 'CNY',
      'Australia': 'AUD',
      'Indonesia': 'IDR',
      'Singapore': 'SGD',
      'Malaysia': 'MYR',
      'Thailand': 'THB',
      'Philippines': 'PHP',
      'India': 'INR',
      'Brazil': 'BRL',
      'Mexico': 'MXN',
      'South Korea': 'KRW'
    };
    return currencyMap[country] || 'USD';
  };

  // Format price with currency
  const formatPrice = (price: number, currency: string): string => {
    const symbols: Record<string, string> = {
      'USD': '$', 'EUR': '€', 'GBP': '£', 'JPY': '¥', 'CNY': '¥',
      'IDR': 'Rp', 'SGD': 'S$', 'MYR': 'RM', 'THB': '฿', 'PHP': '₱',
      'INR': '₹', 'AUD': 'A$', 'CAD': 'C$', 'BRL': 'R$', 'MXN': '$',
      'KRW': '₩'
    };
    const symbol = symbols[currency] || '$';
    
    if (currency === 'IDR') {
      return `${symbol}${(price * 15000).toLocaleString()}`;
    } else if (currency === 'JPY' || currency === 'KRW') {
      return `${symbol}${Math.round(price * 100)}`;
    }
    return `${symbol}${price.toFixed(2)}`;
  };

  // Location search functionality
  const searchLocations = async (query: string) => {
    if (!mapboxKey || query.length < 2) {
      setLocationSuggestions([]);
      return;
    }

    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxKey}&types=country,region,place&limit=10`
      );
      const data = await response.json();
      
      if (data.features) {
        const suggestions: LocationSuggestion[] = data.features.map((feature: any) => ({
          id: feature.id,
          name: feature.place_name,
          country: feature.context?.find((c: any) => c.id.startsWith('country'))?.text || 'Unknown',
          latitude: feature.center[1],
          longitude: feature.center[0],
          currency: getCurrencyByCountry(feature.context?.find((c: any) => c.id.startsWith('country'))?.text || 'Unknown')
        }));
        setLocationSuggestions(suggestions);
      }
    } catch (error) {
      console.error('Location search error:', error);
    }
  };

  const handleLocationSelect = async (location: LocationSuggestion) => {
    setSelectedLocation(location);
    setCurrentCountry(location.country);
    setCurrentCurrency(location.currency);
    setSearchQuery('');
    setShowLocationDropdown(false);
    
    // Update map view
    if (map.current) {
      map.current.flyTo({
        center: [location.longitude, location.latitude],
        zoom: 10,
        duration: 2000
      });
    }
    
    // Search for fuel stations in new location
    await searchFuelStations('fuel stations', { lat: location.latitude, lng: location.longitude });
  };

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    
    // Show location suggestions for location searches
    if (value.length >= 2) {
      searchLocations(value);
      setShowLocationDropdown(true);
    } else {
      setShowLocationDropdown(false);
      setLocationSuggestions([]);
    }
  };

  // Order management functions
  const createOrder = (station: FuelStation, fuelType: string, quantity: number) => {
    const order: Order = {
      id: `order-${Date.now()}`,
      stationName: station.name,
      fuelType,
      quantity,
      totalPrice: station.price * quantity,
      currency: currentCurrency,
      status: 'pending',
      createdAt: new Date(),
      deliveryAddress: selectedLocation?.name || 'Current Location'
    };
    
    setOrders(prev => {
      const newOrders = [...prev, order];
      // Save to localStorage for persistence
      localStorage.setItem('fuelFriendOrders', JSON.stringify(newOrders));
      return newOrders;
    });
    setNotifications(prev => [...prev, `Order created for ${station.name}`]);
    
    // Simulate order progression
    setTimeout(() => updateOrderStatus(order.id, 'confirmed'), 2000);
    setTimeout(() => updateOrderStatus(order.id, 'in_progress'), 5000);
    setTimeout(() => updateOrderStatus(order.id, 'delivered'), 10000);
    setTimeout(() => updateOrderStatus(order.id, 'completed'), 15000);
    
    // Navigate directly to track order page
    setTimeout(() => {
      setLocation(`/track-order/${order.id}`);
    }, 500);
  };

  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    setOrders(prev => {
      const updatedOrders = prev.map(order => 
        order.id === orderId ? { ...order, status } : order
      );
      // Save to localStorage for persistence
      localStorage.setItem('fuelFriendOrders', JSON.stringify(updatedOrders));
      return updatedOrders;
    });
    
    const statusMessages = {
      'pending': 'Order created successfully',
      'confirmed': 'Order confirmed!',
      'in_progress': 'Fuel delivery in progress',
      'delivered': 'Fuel delivered!',
      'completed': 'Order completed - Rate your experience'
    };
    
    setNotifications(prev => [...prev, statusMessages[status]]);
  };

  // Voice search functionality
  const toggleVoiceSearch = async () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      try {
        // Check microphone permission first without triggering browser popup
        const permissionStatus = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        
        if (permissionStatus.state === 'denied') {
          setNotifications(prev => [...prev, 'Microphone access denied. Please enable in browser settings.']);
          return;
        }
        
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        
        recognition.onstart = () => {
          setIsVoiceActive(true);
          setNotifications(prev => [...prev, 'Voice search started - speak now!']);
        };
        
        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setSearchQuery(transcript);
          setNotifications(prev => [...prev, `Searching for: "${transcript}"`]);
          searchFuelStations(transcript, userLocation || undefined);
        };
        
        recognition.onerror = (event: any) => {
          setIsVoiceActive(false);
          if (event.error === 'not-allowed') {
            setNotifications(prev => [...prev, 'Microphone access denied. Enable in browser settings to use voice search.']);
          } else {
            setNotifications(prev => [...prev, `Voice search error: ${event.error}`]);
          }
        };
        
        recognition.onend = () => {
          setIsVoiceActive(false);
        };
        
        recognition.start();
      } catch (error) {
        setNotifications(prev => [...prev, 'Voice search initialization failed']);
      }
    } else {
      setNotifications(prev => [...prev, 'Voice search not supported in this browser']);
    }
  };

  // Filter functionality
  const toggleFilters = () => {
    setShowFilters(!showFilters);
  };

  // Apply filters to fuel stations
  const applyFilter = (filterType: string) => {
    let filtered = [...realFuelStations];
    
    switch (filterType) {
      case 'distance':
        filtered = filtered.sort((a, b) => (a.distance || 0) - (b.distance || 0));
        break;
      case 'price':
        filtered = filtered.sort((a, b) => {
          // Assume the price is in pricePerLiter object or use a default price
          const priceA = typeof a.pricePerLiter === 'object' ? Object.values(a.pricePerLiter)[0] : 35.50;
          const priceB = typeof b.pricePerLiter === 'object' ? Object.values(b.pricePerLiter)[0] : 35.50;
          return priceA - priceB;
        });
        break;
      case 'rating':
        filtered = filtered.sort((a, b) => parseFloat(String(b.rating)) - parseFloat(String(a.rating)));
        break;
      case 'brand':
        // Sort by station name (alphabetical)
        filtered = filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        // Reset to original order
        filtered = [...realFuelStations];
        break;
    }
    
    setActiveFilter(activeFilter === filterType ? null : filterType);
    setFilteredFuelStations(filtered);
    
    // Add notification
    const filterNames = {
      distance: 'Distance (Nearest first)',
      price: 'Price (Lowest first)', 
      rating: 'Rating (Highest first)',
      brand: 'Name (Alphabetical)'
    };
    
    if (activeFilter !== filterType) {
      setNotifications(prev => [...prev, `Filter applied: ${filterNames[filterType as keyof typeof filterNames]}`]);
    } else {
      setNotifications(prev => [...prev, 'Filter cleared']);
    }
  };

  // Notification management
  const handleNotificationClick = () => {
    // Toggle notifications panel instead of alert
    setShowNotifications(!showNotifications);
  };
  
  // Auto-search nearby fuel stations when location is acquired
  useEffect(() => {
    if (userLocation && mapboxKey && realFuelStations.length === 0) {
      console.log('🔍 Auto-searching nearby fuel stations globally...');
      // Small delay to ensure map is loaded
      setTimeout(() => {
        searchFuelStations('fuel', userLocation);
      }, 1000);
    }
  }, [userLocation, mapboxKey]);
  
  // Load existing orders from localStorage on component mount
  useEffect(() => {
    const savedOrders = localStorage.getItem('fuelFriendOrders');
    if (savedOrders) {
      try {
        const parsedOrders = JSON.parse(savedOrders).map((order: any) => ({
          ...order,
          createdAt: new Date(order.createdAt)
        }));
        setOrders(parsedOrders);
      } catch (error) {
        console.error('Error loading saved orders:', error);
      }
    }
  }, []);

  const handleStationSelect = async (stationId: string) => {
    console.log('🏪 Station selected:', stationId);
    
    // Find the selected station
    const selectedStation = realFuelStations.find(station => station.id === stationId);
    if (!selectedStation) {
      console.error('❌ Station not found:', stationId);
      return;
    }

    try {
      // Get current location data with proper currency mapping
      const getCurrencyForCountry = (country: string) => {
        const currencyMap = {
          'United States': { currency: 'USD', symbol: '$' },
          'USA': { currency: 'USD', symbol: '$' },
          'Canada': { currency: 'CAD', symbol: 'C$' },
          'United Kingdom': { currency: 'GBP', symbol: '£' },
          'UK': { currency: 'GBP', symbol: '£' },
          'Singapore': { currency: 'SGD', symbol: 'S$' },
          'Japan': { currency: 'JPY', symbol: '¥' },
          'Indonesia': { currency: 'IDR', symbol: 'Rp' },
          'Australia': { currency: 'AUD', symbol: 'A$' },
          'Germany': { currency: 'EUR', symbol: '€' },
          'France': { currency: 'EUR', symbol: '€' },
          'default': { currency: 'USD', symbol: '$' }
        };
        return currencyMap[country] || currencyMap['default'];
      };
      
      const countryCode = currentCountry === 'United States' ? 'US' : 
                         currentCountry === 'United Kingdom' ? 'GB' :
                         currentCountry === 'Singapore' ? 'SG' :
                         currentCountry === 'Japan' ? 'JP' :
                         currentCountry === 'Indonesia' ? 'ID' :
                         currentCountry === 'Australia' ? 'AU' :
                         currentCountry === 'Germany' ? 'DE' :
                         currentCountry === 'France' ? 'FR' : 'US';
      
      const currencyInfo = getCurrencyForCountry(currentCountry);
      
      let currentLocationData = userLocation ? {
        latitude: userLocation.lat,
        longitude: userLocation.lng,
        country: currentCountry,
        city: 'Current Location',
        countryCode: countryCode,
        address: `${currentCountry}`,
        currency: currencyInfo.currency,
        currencySymbol: currencyInfo.symbol
      } : null;
      
      console.log('🌍 Location Data:', currentLocationData);

      // Store current location data for StationDetails to use
      if (currentLocationData) {
        localStorage.setItem('currentLocationData', JSON.stringify(currentLocationData));
        console.log('📍 Location data stored:', currentLocationData);
      }

      // Create comprehensive station data with proper structure for stationService
      const stationData = {
        id: selectedStation.id,
        name: selectedStation.name,
        address: selectedStation.address || 'Station Address',
        city: selectedStation.city || 'City',
        country: selectedStation.country || currentCountry,
        countryCode: selectedStation.countryCode || 'ID',
        latitude: selectedStation.latitude,
        longitude: selectedStation.longitude,
        rating: selectedStation.rating || 4.5,
        reviewCount: selectedStation.reviewCount || 50,
        pricePerLiter: selectedStation.pricePerLiter || this.generateRealisticPrices(currentLocationData?.currency || 'USD'),
        currency: currentLocationData?.currency || currentCurrency,
        fuelTypes: selectedStation.fuelTypes || ['Regular', 'Premium', 'Diesel'],
        imageUrl: selectedStation.imageUrl,
        distance: selectedStation.distance || 0
      };
      
      // Store enhanced station data for StationDetails page
      localStorage.setItem('selectedStationData', JSON.stringify(stationData));
      
      console.log('✅ Enhanced station data stored:', stationData);
      console.log('🎯 Navigating to station details with agents...');
      
    } catch (error) {
      console.error('❌ Error processing station selection:', error);
    }
    
    setLocation("/station-details");
  };

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    if (tab === "My Orders") {
      setLocation("/my-orders");
    } else if (tab === "Track Order") {
      // Go to the most recent order if any
      if (orders.length > 0) {
        const latestOrder = orders[orders.length - 1];
        setLocation(`/track-order/${latestOrder.id}`);
      } else {
        setLocation("/my-orders");
      }
    } else if (tab === "Settings") {
      setLocation("/settings");
    }
  };

  return (
    <div className={`relative w-full min-h-screen ${isDarkMode ? 'bg-black' : 'bg-white'}`}>
      {/* Header */}
      <div className={`flex items-center justify-between px-3 py-2 ${isDarkMode ? 'bg-black' : 'bg-white'}`}>
        <div className="w-8 h-8 bg-orange-400 rounded-full flex items-center justify-center">
          <span className="text-white text-sm">👤</span>
        </div>
        <div className="w-40 h-10 flex items-center justify-center">
          <img 
            src={logoImage} 
            alt="FUELFRIENDLY Logo" 
            className="w-full h-auto max-w-full object-contain"
          />
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => {
              toggleDarkMode();
              setNotifications(prev => [...prev, `Switched to ${!isDarkMode ? 'Dark' : 'Light'} Mode`]);
            }}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            {isDarkMode ? <SunIcon className="w-6 h-6 text-gray-600 dark:text-gray-300" /> : <MoonIcon className="w-6 h-6 text-gray-600 dark:text-gray-300" />}
          </button>
          <button 
            onClick={handleNotificationClick}
            className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <BellIcon className="w-6 h-6 text-gray-600" />
            {notifications.length > 0 && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {notifications.length > 9 ? '9+' : notifications.length}
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-3 mb-3">
        <div className="flex items-center space-x-3">
          <div className="flex-1 relative">
            <Input
              type="text"
              placeholder="Search for fuel stations..."
              value={searchQuery}
              onChange={handleSearchInputChange}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-sm"
            />
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
              <img src={searchIcon} alt="Search" className="w-4 h-4 opacity-60" />
            </div>
            <button 
              onClick={toggleVoiceSearch}
              disabled={isSearching}
              className={`absolute right-3 top-1/2 transform -translate-y-1/2 disabled:opacity-50 p-1 rounded-full transition-colors ${
                isVoiceActive ? 'bg-red-100 text-red-500' : 'text-gray-400 hover:text-green-500'
              }`}
            >
              {isSearching ? (
                <div className="w-5 h-5 animate-spin rounded-full border-2 border-green-500 border-t-transparent"></div>
              ) : (
                <MicIcon className={`w-4 h-4 ${isVoiceActive ? 'animate-pulse' : ''}`} />
              )}
            </button>
            
            {/* Location Dropdown */}
            {showLocationDropdown && locationSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-[9999] max-h-60 overflow-y-auto">
                {locationSuggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    onClick={() => handleLocationSelect(suggestion)}
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                  >
                    <div className="font-medium text-gray-900">{suggestion.name}</div>
                    <div className="text-sm text-gray-500">{suggestion.country} • {suggestion.currency}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button 
            onClick={toggleFilters}
            className={`p-3 rounded-2xl transition-colors ${
              showFilters ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <SlidersHorizontalIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Map */}
      <div className="mx-3 mb-4">
        <div className="w-full h-64 rounded-xl overflow-hidden relative bg-gray-100">
          {!mapboxKey && (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-blue-200 via-blue-100 to-green-100 z-10">
              <div className="text-center p-4">
                <MapPinIcon className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <p className="text-sm text-gray-700 mb-2">🔄 Loading Real Map...</p>
                <p className="text-xs text-gray-600">Connecting to Mapbox</p>
                <div className="mt-3 w-6 h-6 mx-auto animate-spin rounded-full border-2 border-green-500 border-t-transparent"></div>
              </div>
            </div>
          )}
          
          {mapboxKey && !showMap && (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-blue-200 via-blue-100 to-green-100 z-10">
              <div className="text-center">
                <MapPinIcon className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">🌍 Initializing Map...</p>
              </div>
            </div>
          )}
          
          {mapboxKey && (
            <div className="relative w-full h-64">
              <div 
                ref={mapContainer} 
                className={`w-full h-full rounded-xl overflow-hidden ${showMap ? 'block' : 'hidden'}`}
              />
              
              {/* Elegant Icon Controls */}
              {showMap && showMapControls && (
                <>
                  {/* Map Style Icons - Top Left */}
                  <div className="absolute top-2 left-2 z-50 flex space-x-1">
                    <button
                      onClick={() => {
                        setMapStyle('mapbox://styles/mapbox/streets-v11');
                        if (map.current) map.current.setStyle('mapbox://styles/mapbox/streets-v11');
                      }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-lg transition-all hover:scale-110 ${mapStyle.includes('streets') ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
                      title="Streets"
                    >
                      🗺️
                    </button>
                    <button
                      onClick={() => {
                        setMapStyle('mapbox://styles/mapbox/satellite-streets-v11');
                        if (map.current) map.current.setStyle('mapbox://styles/mapbox/satellite-streets-v11');
                      }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-lg transition-all hover:scale-110 ${mapStyle.includes('satellite') ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
                      title="Satellite"
                    >
                      🛰️
                    </button>
                    <button
                      onClick={() => {
                        setMapStyle('mapbox://styles/mapbox/dark-v10');
                        if (map.current) map.current.setStyle('mapbox://styles/mapbox/dark-v10');
                      }}
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shadow-lg transition-all hover:scale-110 ${mapStyle.includes('dark') ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
                      title="Dark"
                    >
                      🌙
                    </button>
                    <button
                      onClick={() => {
                        setMapStyle('mapbox://styles/mapbox/outdoors-v11');
                        if (map.current) map.current.setStyle('mapbox://styles/mapbox/outdoors-v11');
                      }}
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shadow-lg transition-all hover:scale-110 ${mapStyle.includes('outdoors') ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
                      title="Outdoors"
                    >
                      🏔️
                    </button>
                  </div>
                  
                  {/* Quick Action Icons - Bottom Left */}
                  <div className="absolute bottom-4 left-4 z-50 flex space-x-2">
                    <button
                      onClick={() => {
                        if (map.current && userLocation) {
                          map.current.flyTo({
                            center: [userLocation.lng, userLocation.lat],
                            zoom: 15,
                            duration: 2000
                          });
                        }
                      }}
                      className="w-12 h-12 bg-green-500 text-white rounded-full flex items-center justify-center text-xl shadow-lg hover:bg-green-600 transition-all hover:scale-110"
                      title="Go to My Location"
                    >
                      📍
                    </button>
                    <button
                      onClick={() => {
                        const loc = userLocation || { lat: 40.7128, lng: -74.006 };
                        searchFuelStations('gas station', loc);
                      }}
                      className="w-12 h-12 bg-blue-500 text-white rounded-full flex items-center justify-center text-xl shadow-lg hover:bg-blue-600 transition-all hover:scale-110"
                      title="Find Nearby Stations"
                    >
                      ⛽
                    </button>
                  </div>
                </>
              )}
              
              {/* Click Instruction */}
              {showMap && (
                <div className="absolute bottom-4 right-4 z-40 bg-black bg-opacity-75 text-white px-3 py-2 rounded-lg text-xs">
                  💡 Click anywhere on map to search for fuel stations
                </div>
              )}
              
              {/* Map Controls Toggle */}
              {showMap && (
                <button
                  onClick={() => setShowMapControls(!showMapControls)}
                  className="absolute top-4 right-4 z-50 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg hover:bg-gray-100 transition-colors"
                >
                  {showMapControls ? '❌' : '⚙️'}
                </button>
              )}

              {/* Filter Panel Overlay */}
              {showFilters && showMap && (
                <div className="absolute top-16 right-4 z-50 bg-white rounded-2xl border border-gray-200 p-4 shadow-lg w-72 max-h-80 overflow-y-auto">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900">🔧 Filter Options</h3>
                    <button 
                      onClick={() => setShowFilters(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => applyFilter('distance')}
                      className={`p-3 rounded-xl text-left transition-colors ${
                        activeFilter === 'distance' 
                          ? 'bg-green-100 border-2 border-green-500' 
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <div className="text-sm font-medium text-gray-900">
                        📍 Distance {activeFilter === 'distance' && '✓'}
                      </div>
                      <div className="text-xs text-gray-500">Sort by nearest</div>
                    </button>
                    <button 
                      onClick={() => applyFilter('price')}
                      className={`p-3 rounded-xl text-left transition-colors ${
                        activeFilter === 'price' 
                          ? 'bg-green-100 border-2 border-green-500' 
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <div className="text-sm font-medium text-gray-900">
                        💰 Price {activeFilter === 'price' && '✓'}
                      </div>
                      <div className="text-xs text-gray-500">Lowest first</div>
                    </button>
                    <button 
                      onClick={() => applyFilter('rating')}
                      className={`p-3 rounded-xl text-left transition-colors ${
                        activeFilter === 'rating' 
                          ? 'bg-green-100 border-2 border-green-500' 
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <div className="text-sm font-medium text-gray-900">
                        ⭐ Rating {activeFilter === 'rating' && '✓'}
                      </div>
                      <div className="text-xs text-gray-500">Highest rated</div>
                    </button>
                    <button 
                      onClick={() => applyFilter('brand')}
                      className={`p-3 rounded-xl text-left transition-colors ${
                        activeFilter === 'brand' 
                          ? 'bg-green-100 border-2 border-green-500' 
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <div className="text-sm font-medium text-gray-900">
                        🏢 Name {activeFilter === 'brand' && '✓'}
                      </div>
                      <div className="text-xs text-gray-500">Sort by name</div>
                    </button>
                  </div>
                  
                  {/* Clear All Filters Button */}
                  {activeFilter && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <button 
                        onClick={() => {
                          setActiveFilter(null);
                          setFilteredFuelStations([...realFuelStations]);
                          setNotifications(prev => [...prev, 'All filters cleared']);
                        }}
                        className="w-full p-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        🗑️ Clear All Filters
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Notifications Panel Overlay */}
              {showNotifications && showMap && (
                <div className="absolute top-16 left-4 z-50 bg-white rounded-2xl border border-gray-200 shadow-lg w-80 max-h-80 overflow-hidden">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">🔔 Notifications</h3>
                    <button 
                      onClick={() => setShowNotifications(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    {notifications.length > 0 ? (
                      <div className="divide-y divide-gray-100">
                        {notifications.slice().reverse().map((notification, index) => (
                          <div key={index} className="p-3 hover:bg-gray-50">
                            <div className="text-sm text-gray-900">{notification}</div>
                            <div className="text-xs text-gray-500 mt-1">Just now</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-center">
                        <div className="text-gray-400 mb-2">🔔</div>
                        <div className="text-sm text-gray-500">No notifications yet</div>
                      </div>
                    )}
                  </div>
                  <div className="p-3 border-t border-gray-100">
                    <button 
                      onClick={() => setNotifications([])}
                      className="w-full text-center text-sm text-red-500 hover:text-red-600"
                    >
                      Clear All
                    </button>
                  </div>
                </div>
              )}

              {/* Animated Fuel Agents - Only inside mapbox */}
              {showMap && animatedAgents.map((agent) => (
                <div 
                  key={agent.id}
                  className="absolute cursor-pointer"
                  style={{
                    left: `${agent.x}%`,
                    top: `${agent.y}%`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: 1000,
                    animation: `agentBounce 2s ease-in-out infinite ${Math.random() * 2}s, agentFloat 3s ease-in-out infinite ${Math.random() * 1.5}s`,
                    animationDelay: `${Math.random() * 2}s`
                  }}
                  onClick={() => {
                    // Toggle speech bubble for this agent
                    setAnimatedAgents(prev => prev.map(a => 
                      a.id === agent.id 
                        ? { ...a, showBubble: !a.showBubble }
                        : { ...a, showBubble: false } // Hide others
                    ));
                  }}
                >
                  {/* Fuel Agent Character Image */}
                  <div className="relative drop-shadow-lg hover:scale-110 transition-transform">
                    <img 
                      src={agentImage}
                      alt="Fuel Agent"
                      className="w-12 h-12 object-contain"
                      style={{ filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.3))' }}
                    />
                    
                    {/* Speech Bubble - only show when clicked */}
                    {agent.showBubble && (
                      <div 
                        className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-white rounded-xl shadow-lg border border-gray-200 px-3 py-2 min-w-max max-w-40"
                        style={{
                          animation: `bubblePop 0.8s ease-out both`
                        }}
                      >
                        <div className="text-xs font-medium text-gray-800 text-center leading-tight">
                          {agent.message}
                        </div>
                        {/* Bubble Tail */}
                        <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-white border-b border-r border-gray-200 rotate-45"></div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>


      {/* Location Info */}
      {selectedLocation && (
        <div className="mx-4 mb-4 bg-gradient-to-r from-green-100 to-blue-100 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-gray-900">📍 Current Search Location</div>
              <div className="text-xs text-gray-600">{selectedLocation.name}</div>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-green-600">{selectedLocation.currency}</div>
              <div className="text-xs text-gray-500">Currency</div>
            </div>
          </div>
        </div>
      )}


      {/* Fuel Station nearby */}
      <div className="px-3 mb-16">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Fuel Stations Nearby
            </h2>
            {activeFilter && (
              <p className="text-sm text-green-600">Filtered by: {activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)}</p>
            )}
          </div>
        </div>
        
        {isSearching && (
          <div className="text-center py-4">
            <div className="w-8 h-8 mx-auto animate-spin rounded-full border-2 border-green-500 border-t-transparent mb-2"></div>
            <p className="text-sm text-gray-600">Searching for fuel stations...</p>
          </div>
        )}
        
        <div className="space-y-4">
          {(filteredFuelStations.length > 0 ? filteredFuelStations : realFuelStations).length > 0 ? (
            (filteredFuelStations.length > 0 ? filteredFuelStations : realFuelStations).map((station: FuelStation) => (
              <div key={station.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex p-4">
                  <div className="w-16 h-16 bg-white rounded-xl mr-4 flex items-center justify-center border border-gray-200 overflow-hidden">
                    <img 
                      src={fuelStationImage}
                      alt="Fuel Station"
                      className="w-12 h-12 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/48x48/10b981/ffffff?text=⛽';
                      }}
                    />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">{station.name}</h3>
                    {station.address && (
                      <p className="text-xs text-gray-500 mb-2 truncate">{station.address}</p>
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center">
                        <img src={priceIcon} alt="Price" className="w-3 h-3 mr-2" />
                        <span className="text-sm text-gray-600">Price</span>
                        <span className="ml-auto font-semibold text-green-600">
                          {(() => {
                            const currencySymbols: Record<string, string> = {
                              'Indonesia': 'Rp', 'Singapore': 'S$', 'Japan': '¥', 'United Kingdom': '£',
                              'Brazil': 'R$', 'Australia': 'A$', 'Canada': 'C$', 'Germany': '€',
                              'France': '€', 'Spain': '€', 'Italy': '€', 'Netherlands': '€',
                              'India': '₹', 'China': '¥', 'South Korea': '₩', 'Mexico': '$',
                              'Thailand': '฿', 'Philippines': '₱', 'Malaysia': 'RM'
                            };
                            const currencyByCode: Record<string, string> = {
                              'IDR': 'Rp', 'SGD': 'S$', 'JPY': '¥', 'GBP': '£', 'BRL': 'R$',
                              'AUD': 'A$', 'CAD': 'C$', 'EUR': '€', 'INR': '₹', 'CNY': '¥',
                              'KRW': '₩', 'MXN': '$', 'THB': '฿', 'PHP': '₱', 'MYR': 'RM'
                            };
                            const currencySymbol = currencySymbols[currentCountry] || 
                              currencyByCode[selectedLocation?.currency || ''] || '$';
                            
                            // Adjust price based on location/currency
                            const exchangeRates: Record<string, number> = {
                              'Indonesia': 15000, 'Singapore': 1.35, 'Japan': 150, 'United Kingdom': 0.80,
                              'Brazil': 5.20, 'Australia': 1.50, 'Canada': 1.35, 'Germany': 0.92,
                              'France': 0.92, 'Spain': 0.92, 'Italy': 0.92, 'Netherlands': 0.92,
                              'India': 82.75, 'China': 7.25, 'South Korea': 1320, 'Mexico': 18.50,
                              'Thailand': 36.0, 'Philippines': 56.0, 'Malaysia': 4.70
                            };
                            const ratesByCode: Record<string, number> = {
                              'IDR': 15000, 'SGD': 1.35, 'JPY': 150, 'GBP': 0.80, 'BRL': 5.20,
                              'AUD': 1.50, 'CAD': 1.35, 'EUR': 0.92, 'INR': 82.75, 'CNY': 7.25,
                              'KRW': 1320, 'MXN': 18.50, 'THB': 36.0, 'PHP': 56.0, 'MYR': 4.70
                            };
                            let basePrice = 35.50; // Base price in USD
                            const exchangeRate = exchangeRates[currentCountry] || 
                              ratesByCode[selectedLocation?.currency || ''] || 1.0;
                            basePrice = basePrice * exchangeRate;
                            
                            const price = typeof station.pricePerLiter === 'object' 
                              ? Object.values(station.pricePerLiter)[0] || basePrice
                              : basePrice;
                            
                            return `${currencySymbol}${price.toFixed(2)}`;
                          })()} 
                        </span>
                      </div>
                      <div className="flex items-center">
                        <img src={locationIcon} alt="Distance" className="w-3 h-3 mr-2" />
                        <span className="text-sm text-gray-600">Distance</span>
                        <span className="ml-auto text-gray-900">{station.distance?.toFixed(1) || '0.0'} mi</span>
                      </div>
                      <div className="flex items-center">
                        <img src={starIcon} alt="Rating" className="w-3 h-3 mr-2" />
                        <span className="text-sm text-gray-600">Reviews</span>
                        <span className="ml-auto text-gray-900">⭐ {parseFloat(String(station.rating)).toFixed(1)} ({station.reviewCount || 0})</span>
                      </div>
                    </div>
                    <div className="flex mt-3">
                      <Button 
                        onClick={() => handleStationSelect(station.id)}
                        className="w-full bg-green-500 hover:bg-green-600 text-white py-2 rounded-xl text-sm font-medium"
                      >
Select Station
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              <LocateIcon className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p className="text-lg font-medium mb-2">
                {isSearching ? 'Searching...' : (mapboxKey ? 'No fuel stations found' : 'Waiting for map to load')}
              </p>
              <p className="text-sm mb-4">
                {isSearching ? 'Please wait while we find fuel stations near you' : 
                 (mapboxKey ? 'Try searching for a different location or use the search bar above' :
                  'Map is loading, please wait...')}
              </p>
              {mapboxKey && !isSearching && (
                <div className="space-y-2">
                  <Button 
                    onClick={() => {
                      const loc = userLocation || { lat: 40.7128, lng: -74.006 };
                      searchFuelStations('gas station', loc);
                    }}
                    className="bg-green-500 hover:bg-green-600 text-white px-6 py-2 rounded-xl mr-2"
                  >
                    🔍 Search Nearby
                  </Button>
                  <Button 
                    onClick={() => {
                      setSearchQuery('Jakarta gas station');
                      searchFuelStations('Jakarta gas station');
                    }}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-xl"
                  >
                    🌍 Try Jakarta
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2">
        <div className="flex justify-around items-center">
          <button 
            onClick={() => handleTabClick("Home")}
            className={`flex flex-col items-center py-2 px-3 ${activeTab === "Home" ? "opacity-100" : "opacity-60"}`}
          >
            <img src={homeIcon} alt="Home" className="w-12 h-12 object-contain" />
          </button>
          <button 
            onClick={() => handleTabClick("My Orders")}
            className={`flex flex-col items-center py-2 px-3 ${activeTab === "My Orders" ? "opacity-100" : "opacity-60"}`}
          >
            <img src={myOrdersIcon} alt="My Orders" className="w-12 h-12 object-contain" />
          </button>
          <button 
            onClick={() => handleTabClick("Track Order")}
            className={`flex flex-col items-center py-2 px-3 ${activeTab === "Track Order" ? "opacity-100" : "opacity-60"}`}
          >
            <img src={trackOrderIcon} alt="Track Order" className="w-14 h-14 object-contain" />
          </button>
          <button 
            onClick={() => handleTabClick("Settings")}
            className={`flex flex-col items-center py-2 px-3 ${activeTab === "Settings" ? "opacity-100" : "opacity-60"}`}
          >
            <img src={settingsIcon} alt="Settings" className="w-12 h-12 object-contain" />
          </button>
        </div>
        
        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mx-auto mt-2"></div>
      </div>
    </div>
  );
};