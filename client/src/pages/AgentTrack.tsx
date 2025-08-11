import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { ChevronLeftIcon, PhoneIcon, MessageCircleIcon, CheckCircleIcon, MapPinIcon } from "lucide-react";
import { BottomNavigation } from "@/components/BottomNavigation";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface Customer {
  id: string;
  name: string;
  avatar: string;
  phone: string;
  currentLocation: {
    latitude: number;
    longitude: number;
  };
  destination: {
    latitude: number;
    longitude: number;
    address: string;
  };
  estimatedArrival: string;
  orderDetails: {
    fuelType: string;
    quantity: number;
    totalPrice: number;
    currency: string;
  };
}

export const AgentTrack = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode } = useTheme();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Mock customer data
  const customer: Customer = {
    id: "CUST-001",
    name: "Sarah Wilson",
    avatar: "👩🏻",
    phone: "+62 812-3456-7890",
    currentLocation: {
      latitude: -6.2088,
      longitude: 106.8456
    },
    destination: {
      latitude: -6.2146,
      longitude: 106.8451,
      address: "Jl. Sudirman No. 123, Jakarta"
    },
    estimatedArrival: "8 minutes",
    orderDetails: {
      fuelType: "Regular",
      quantity: 25,
      totalPrice: 350000,
      currency: "IDR"
    }
  };

  // Agent location (fuel station)
  const agentLocation = {
    latitude: -6.2146,
    longitude: 106.8451
  };

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Initialize map
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [customer.destination.longitude, customer.destination.latitude],
      zoom: 14,
      accessToken: 'pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw'
    });

    map.current.on('load', () => {
      setMapLoaded(true);
      
      // Add customer marker
      new mapboxgl.Marker({ color: '#3b82f6' })
        .setLngLat([customer.currentLocation.longitude, customer.currentLocation.latitude])
        .setPopup(new mapboxgl.Popup().setHTML(`<div><strong>${customer.name}</strong><br/>Current Location</div>`))
        .addTo(map.current!);

      // Add agent/destination marker
      new mapboxgl.Marker({ color: '#22c55e' })
        .setLngLat([customer.destination.longitude, customer.destination.latitude])
        .setPopup(new mapboxgl.Popup().setHTML(`<div><strong>Fuel Station</strong><br/>${customer.destination.address}</div>`))
        .addTo(map.current!);

      // Add route line
      map.current!.addSource('route', {
        'type': 'geojson',
        'data': {
          'type': 'Feature',
          'properties': {},
          'geometry': {
            'type': 'LineString',
            'coordinates': [
              [customer.currentLocation.longitude, customer.currentLocation.latitude],
              [customer.destination.longitude, customer.destination.latitude]
            ]
          }
        }
      });

      map.current!.addLayer({
        'id': 'route',
        'type': 'line',
        'source': 'route',
        'layout': {
          'line-join': 'round',
          'line-cap': 'round'
        },
        'paint': {
          'line-color': '#3b82f6',
          'line-width': 4,
          'line-dasharray': [2, 2]
        }
      });

      // Fit map to show both points
      const bounds = new mapboxgl.LngLatBounds();
      bounds.extend([customer.currentLocation.longitude, customer.currentLocation.latitude]);
      bounds.extend([customer.destination.longitude, customer.destination.latitude]);
      map.current!.fitBounds(bounds, { padding: 50 });
    });

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  const formatCurrency = (amount: number, currency: string = "IDR") => {
    if (currency === "IDR") {
      return `Rp ${amount.toLocaleString('id-ID')}`;
    }
    return `${currency} ${amount.toLocaleString()}`;
  };

  return (
    <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} transition-colors duration-200`}>
      {/* Header */}
      <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} p-4 shadow-sm border-b transition-colors duration-200`}>
        <div className="flex items-center gap-3">
          <button onClick={() => setLocation('/agent-waiting')}>
            <ChevronLeftIcon className={`w-6 h-6 ${isDarkMode ? 'text-white' : 'text-gray-700'}`} />
          </button>
          <h1 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Track Customer
          </h1>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative h-64">
        <div ref={mapContainer} className="w-full h-full" />
        {!mapLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-200">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
          </div>
        )}
      </div>

      {/* Customer Info Card */}
      <div className="p-4">
        <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm transition-colors duration-200`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-400 rounded-full flex items-center justify-center">
                <span className="text-2xl">{customer.avatar}</span>
              </div>
              <div>
                <h2 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {customer.name}
                </h2>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  ETA: {customer.estimatedArrival}
                </p>
              </div>
            </div>
            <div className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm font-medium">
              En Route
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Fuel Type</p>
              <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                {customer.orderDetails.fuelType}
              </p>
            </div>
            <div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Quantity</p>
              <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                {customer.orderDetails.quantity}L
              </p>
            </div>
          </div>

          <div className="mb-4">
            <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Total Amount</p>
            <p className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              {formatCurrency(customer.orderDetails.totalPrice, customer.orderDetails.currency)}
            </p>
          </div>

          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <MapPinIcon className={`w-4 h-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`} />
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Destination</p>
            </div>
            <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              {customer.destination.address}
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => setLocation('/call')}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-xl flex items-center justify-center gap-2"
            >
              <PhoneIcon className="w-5 h-5" />
              Call
            </Button>
            <Button
              onClick={() => setLocation('/message')}
              className="flex-1 bg-purple-500 hover:bg-purple-600 text-white py-3 rounded-xl flex items-center justify-center gap-2"
            >
              <MessageCircleIcon className="w-5 h-5" />
              Message
            </Button>
          </div>
        </div>
      </div>

      {/* Delivery Instructions */}
      <div className="px-4 pb-20">
        <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm transition-colors duration-200`}>
          <h3 className={`font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Delivery Instructions
          </h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircleIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Prepare fuel equipment
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  25L Regular fuel ready
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white font-bold">
                2
              </div>
              <div>
                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Wait for customer arrival
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Customer will contact upon arrival
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-gray-600 font-bold">
                3
              </div>
              <div>
                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Complete delivery
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Verify payment and finish order
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNavigation activeTab="track" />
    </div>
  );
};