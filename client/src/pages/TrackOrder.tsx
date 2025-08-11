import { useState, useEffect, useRef } from "react";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon, MapPinIcon, ClockIcon, CheckCircleIcon, TruckIcon, PhoneIcon, MessageCircleIcon } from "lucide-react";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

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

interface TrackingStep {
  title: string;
  description: string;
  completed: boolean;
  time?: string;
  icon: React.ReactNode;
}

interface Driver {
  name: string;
  avatar: string;
  phone: string;
  vehicle: string;
  rating: number;
}

// Detect location from coordinates
const detectLocationFromCoords = (lat: number, lng: number): string => {
  // Indonesia
  if (lat >= -11 && lat <= 6 && lng >= 95 && lng <= 141) {
    return 'Indonesia';
  }
  // Singapore
  if (lat >= 1.2 && lat <= 1.5 && lng >= 103.6 && lng <= 104.0) {
    return 'Singapore';
  }
  // Japan
  if (lat >= 24 && lat <= 46 && lng >= 123 && lng <= 146) {
    return 'Japan';
  }
  // UK
  if (lat >= 49.9 && lat <= 60.9 && lng >= -8.2 && lng <= 1.8) {
    return 'UK';
  }
  // Germany
  if (lat >= 47.3 && lat <= 55.1 && lng >= 5.9 && lng <= 15.0) {
    return 'Germany';
  }
  // Australia
  if (lat >= -44.0 && lat <= -10.0 && lng >= 113.0 && lng <= 154.0) {
    return 'Australia';
  }
  return 'USA'; // Default
};

// Location-based driver data
const getDriverData = (searchLocation: string): Driver => {
  const location = searchLocation?.toLowerCase() || 'indonesia';
  
  if (location.includes('indonesia') || location.includes('jakarta') || location.includes('bali')) {
    return {
      name: 'Ahmad Rahman',
      avatar: '👨🏽',
      phone: '+62812345678',
      vehicle: 'Fuel Friend',
      rating: 4.9
    };
  } else if (location.includes('singapore')) {
    return {
      name: 'Wei Ming Tan',
      avatar: '👨🏻',
      phone: '+6591234567',
      vehicle: 'Fuel Friend',
      rating: 4.8
    };
  } else if (location.includes('japan') || location.includes('tokyo')) {
    return {
      name: 'Hiroshi Tanaka',
      avatar: '👨🏻',
      phone: '+8190123456',
      vehicle: 'Fuel Friend',
      rating: 4.9
    };
  } else if (location.includes('uk') || location.includes('london') || location.includes('england')) {
    return {
      name: 'James Wilson',
      avatar: '👨🏼',
      phone: '+447123456789',
      vehicle: 'Fuel Friend',
      rating: 4.7
    };
  } else if (location.includes('australia') || location.includes('sydney')) {
    return {
      name: 'Jack Morrison',
      avatar: '👨🏼',
      phone: '+61412345678',
      vehicle: 'Fuel Friend',
      rating: 4.8
    };
  } else if (location.includes('canada') || location.includes('toronto')) {
    return {
      name: 'Ryan MacDonald',
      avatar: '👨🏼',
      phone: '+14165551234',
      vehicle: 'Fuel Friend',
      rating: 4.6
    };
  } else if (location.includes('germany') || location.includes('berlin')) {
    return {
      name: 'Hans Mueller',
      avatar: '👨🏼',
      phone: '+4915712345678',
      vehicle: 'Fuel Friend',
      rating: 4.9
    };
  } else if (location.includes('france') || location.includes('paris')) {
    return {
      name: 'Pierre Dupont',
      avatar: '👨🏻',
      phone: '+33612345678',
      vehicle: 'Fuel Friend',
      rating: 4.8
    };
  } else {
    // Default to USA
    return {
      name: 'Michael Johnson',
      avatar: '👨🏼',
      phone: '+15551234567',
      vehicle: 'Fuel Friend',
      rating: 4.8
    };
  }
};

export const TrackOrder = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/track-order/:orderId");
  const [order, setOrder] = useState<Order | null>(null);
  const [estimatedDelivery, setEstimatedDelivery] = useState<string>("");
  const [driver, setDriver] = useState<Driver | null>(null);
  const [mapboxKey, setMapboxKey] = useState<string | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [stationLocation, setStationLocation] = useState<{lat: number, lng: number} | null>(null);
  const [currentDriverLocation, setCurrentDriverLocation] = useState<{lat: number, lng: number} | null>(null);

  // Fetch Mapbox configuration
  useEffect(() => {
    const fetchMapboxConfig = async () => {
      try {
        const response = await fetch('/api/config/mapbox');
        const data = await response.json();
        if (data.success && data.data.mapboxPublicKey) {
          setMapboxKey(data.data.mapboxPublicKey);
        }
      } catch (error) {
        console.error('Failed to fetch Mapbox config:', error);
      }
    };
    fetchMapboxConfig();
  }, []);

  // Load order data and driver info
  useEffect(() => {
    if (params?.orderId) {
      // Load order from localStorage
      const savedOrders = localStorage.getItem('fuelFriendOrders');
      if (savedOrders) {
        const orders = JSON.parse(savedOrders).map((o: any) => ({
          ...o,
          createdAt: new Date(o.createdAt)
        }));
        const foundOrder = orders.find((o: Order) => o.id === params.orderId);
        if (foundOrder) {
          setOrder(foundOrder);
          
          // Get driver data based on multiple location sources
          let locationForDriver = 'Indonesia'; // Default to Indonesia for now
          
          // Try to get from station data first
          const stationDataStr = localStorage.getItem('selectedStationData');
          if (stationDataStr) {
            try {
              const stationData = JSON.parse(stationDataStr);
              locationForDriver = stationData.searchLocation || stationData.address || locationForDriver;
            } catch (e) {}
          }
          
          // Fallback to selectedLocation
          if (locationForDriver === 'Indonesia') {
            const selectedLocation = localStorage.getItem('selectedLocation');
            if (selectedLocation && selectedLocation !== 'USA') {
              locationForDriver = selectedLocation;
            }
          }
          
          console.log('🚕 Using location for driver:', locationForDriver);
          const driverData = getDriverData(locationForDriver);
          setDriver(driverData);
          
          // Calculate estimated delivery time
          const now = new Date();
          let estimatedTime = new Date(now.getTime() + 45 * 60000);
          if (foundOrder.status === 'in_progress') {
            estimatedTime = new Date(now.getTime() + 15 * 60000);
          } else if (foundOrder.status === 'delivered') {
            estimatedTime = foundOrder.createdAt;
          }
          setEstimatedDelivery(estimatedTime.toLocaleTimeString());
        }
      }
    }
  }, [params?.orderId]);

  // Get user location and detect country for better driver matching
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(location);
          
          // Update driver if we don't have one yet or if using default
          if (!driver || driver.name === 'Michael Johnson') {
            const detectedCountry = detectLocationFromCoords(location.lat, location.lng);
            console.log('🌍 Detected country from coordinates:', detectedCountry);
            const newDriverData = getDriverData(detectedCountry);
            setDriver(newDriverData);
          }
        },
        () => {
          // Default to Indonesia coordinates based on console logs
          setUserLocation({ lat: -6.9394, lng: 107.5860 });
          if (!driver) {
            const driverData = getDriverData('Indonesia');
            setDriver(driverData);
          }
        }
      );
    } else {
      setUserLocation({ lat: -6.9394, lng: 107.5860 });
      if (!driver) {
        const driverData = getDriverData('Indonesia');
        setDriver(driverData);
      }
    }
  }, [driver]);

  // Initialize map
  useEffect(() => {
    if (mapboxKey && mapContainer.current && userLocation && !map.current) {
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/streets-v11',
        center: [userLocation.lng, userLocation.lat],
        zoom: 13,
        accessToken: mapboxKey
      });

      // Add navigation controls
      map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

      // Set station location (nearby the user)
      const stationLoc = {
        lat: userLocation.lat + 0.01,
        lng: userLocation.lng + 0.01
      };
      setStationLocation(stationLoc);

      // Set driver location (between user and station)
      const driverLoc = {
        lat: userLocation.lat + 0.005,
        lng: userLocation.lng + 0.005
      };
      setCurrentDriverLocation(driverLoc);

      map.current.on('load', () => {
        if (!map.current) return;

        // Add user marker
        new mapboxgl.Marker({ color: '#3B82F6' })
          .setLngLat([userLocation.lng, userLocation.lat])
          .setPopup(new mapboxgl.Popup().setHTML('<strong>Your Location</strong>'))
          .addTo(map.current!);

        // Add station marker
        new mapboxgl.Marker({ color: '#10B981' })
          .setLngLat([stationLoc.lng, stationLoc.lat])
          .setPopup(new mapboxgl.Popup().setHTML('<strong>Fuel Station</strong>'))
          .addTo(map.current!);

        // Add driver marker
        new mapboxgl.Marker({ color: '#F59E0B' })
          .setLngLat([driverLoc.lng, driverLoc.lat])
          .setPopup(new mapboxgl.Popup().setHTML('<strong>Driver Location</strong>'))
          .addTo(map.current!);

        // Add route line
        map.current!.addSource('route', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: [
                [userLocation.lng, userLocation.lat],
                [driverLoc.lng, driverLoc.lat],
                [stationLoc.lng, stationLoc.lat]
              ]
            }
          }
        });

        map.current!.addLayer({
          id: 'route',
          type: 'line',
          source: 'route',
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-color': '#3B82F6',
            'line-width': 4,
            'line-opacity': 0.8
          }
        });

        // Fit map to show all markers
        const bounds = new mapboxgl.LngLatBounds()
          .extend([userLocation.lng, userLocation.lat])
          .extend([stationLoc.lng, stationLoc.lat])
          .extend([driverLoc.lng, driverLoc.lat]);

        map.current!.fitBounds(bounds, {
          padding: 50
        });
      });
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [mapboxKey, userLocation]);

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

  const getTrackingSteps = (status: Order['status'], createdAt: Date): TrackingStep[] => {
    const baseTime = createdAt;
    const steps: TrackingStep[] = [
      {
        title: "Order Placed",
        description: "Your fuel order has been received",
        completed: true,
        time: baseTime.toLocaleTimeString(),
        icon: <CheckCircleIcon className="w-5 h-5 text-green-500" />
      },
      {
        title: "Order Confirmed",
        description: "Station confirmed your order",
        completed: ['confirmed', 'in_progress', 'delivered', 'completed'].includes(status),
        time: ['confirmed', 'in_progress', 'delivered', 'completed'].includes(status) ? 
          new Date(baseTime.getTime() + 2 * 60000).toLocaleTimeString() : undefined,
        icon: <CheckCircleIcon className="w-5 h-5 text-green-500" />
      },
      {
        title: "Delivery Started",
        description: "Driver is on the way to your location",
        completed: ['in_progress', 'delivered', 'completed'].includes(status),
        time: ['in_progress', 'delivered', 'completed'].includes(status) ? 
          new Date(baseTime.getTime() + 5 * 60000).toLocaleTimeString() : undefined,
        icon: <TruckIcon className="w-5 h-5 text-blue-500" />
      },
      {
        title: "Fuel Delivered",
        description: "Your fuel has been delivered successfully",
        completed: ['delivered', 'completed'].includes(status),
        time: ['delivered', 'completed'].includes(status) ? 
          new Date(baseTime.getTime() + 15 * 60000).toLocaleTimeString() : undefined,
        icon: <CheckCircleIcon className="w-5 h-5 text-green-500" />
      }
    ];

    return steps;
  };

  if (!order) {
    return (
      <div className="relative w-full min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <TruckIcon className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Order Not Found</h3>
          <Button 
            onClick={() => setLocation("/my-orders")}
            className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl"
          >
            ← Back to Orders
          </Button>
        </div>
      </div>
    );
  }

  // const trackingSteps = getTrackingSteps(order.status, order.createdAt);

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center">
          <button 
            onClick={() => setLocation("/my-orders")}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors mr-3"
          >
            <ArrowLeftIcon className="w-6 h-6 text-gray-600" />
          </button>
          <h1 className="text-lg font-bold text-gray-900">Track Your Order</h1>
          <div className="ml-auto text-sm text-gray-500">
            #{order.id.slice(-6)}
          </div>
        </div>
      </div>

      {/* Mapbox Container */}
      <div className="relative w-full h-screen pt-16">
        <div 
          ref={mapContainer} 
          className="w-full h-full"
          style={{ height: 'calc(100vh - 64px)' }}
        />
        
        {/* Loading overlay */}
        {!mapboxKey && (
          <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse mx-auto mb-4"></div>
              <div className="text-gray-500">Loading map...</div>
            </div>
          </div>
        )}
      </div>

      {/* Driver Info Card - Fixed at bottom */}
      {driver && (
        <div className="absolute bottom-0 left-0 right-0 z-20 bg-white border-t border-gray-200 p-4">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-2xl">
              {driver.avatar}
            </div>
            <div className="flex-1">
              <div className="font-semibold text-gray-900">{driver.name}</div>
              <div className="text-sm text-gray-600">{driver.vehicle}</div>
              <div className="flex items-center mt-1">
                <span className="text-yellow-500 text-sm mr-1">⭐</span>
                <span className="text-sm text-gray-600">{driver.rating}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600">Delivery Time</div>
              <div className="font-semibold text-green-600">15 min</div>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex space-x-3">
            <Button 
              onClick={() => setLocation('/call')}
              className="flex-1 bg-green-500 hover:bg-green-600 text-white py-3 rounded-xl flex items-center justify-center"
            >
              <PhoneIcon className="w-5 h-5 mr-2" />
              Call
            </Button>
            <Button 
              onClick={() => setLocation('/message')}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-xl flex items-center justify-center"
            >
              <MessageCircleIcon className="w-5 h-5 mr-2" />
              Message
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};