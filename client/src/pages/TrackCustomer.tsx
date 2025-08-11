import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, PhoneIcon, MessageCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTheme } from "@/contexts/ThemeContext";

interface Order {
  id: string;
  customerName: string;
  fuelType: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  scheduledTime: string;
  scheduledDate: string;
  status: string;
  station: {
    name: string;
    address: string;
    city: string;
  };
  specialInstructions?: string;
  paymentMethod: string;
  estimatedDeliveryTime: string;
  createdAt: string;
}

export const TrackCustomer = (): JSX.Element => {
  const [, params] = useRoute("/track-customer/:orderId");
  const [, setLocation] = useLocation();
  const { isDarkMode } = useTheme();

  const orderId = params?.orderId;

  // Fetch order details
  const { data: order, isLoading } = useQuery<Order>({
    queryKey: ['/api/agent/order', orderId],
    queryFn: async () => {
      const response = await fetch(`/api/orders/${orderId}`);
      if (!response.ok) throw new Error('Order not found');
      const data = await response.json();
      return data.data;
    },
    enabled: !!orderId,
  });

  // Mock map placeholder for now since we'll use real Mapbox implementation later
  const mapPlaceholder = "https://api.mapbox.com/styles/v1/mapbox/streets-v11/static/-90.0715,35.1495,13,0/400x300@2x?access_token=pk.eyJ1IjoiZnVlbGZyaWVuZCIsImEiOiJjbTM5eXlyc24wN2kzMmx2OW04cGx6OGxuIn0.example";

  if (isLoading) {
    return (
      <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} flex items-center justify-center`}>
        <p className={isDarkMode ? 'text-white' : 'text-gray-900'}>Loading...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} flex items-center justify-center`}>
        <p className={isDarkMode ? 'text-white' : 'text-gray-900'}>Order not found</p>
      </div>
    );
  }

  return (
    <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} px-4 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} relative z-10`}>
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setLocation('/agent-home')}
            className={`p-2 rounded-lg ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
          >
            <ArrowLeftIcon className={`w-6 h-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`} />
          </button>
          <h1 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Track Customer
          </h1>
        </div>
      </div>

      {/* Map Container */}
      <div className="relative h-[60vh] rounded-lg overflow-hidden">
        <div 
          className="w-full h-full bg-cover bg-center relative"
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800&h=600&fit=crop')"
          }}
        >
          {/* Map Overlay with Memphis style */}
          <div className="absolute inset-0 bg-blue-100 bg-opacity-20"></div>
          
          {/* Customer Location Marker */}
          <div 
            className="absolute z-20"
            style={{ 
              top: '45%', 
              left: '50%', 
              transform: 'translate(-50%, -50%)' 
            }}
          >
            <div className="relative">
              <div className="w-8 h-8 bg-green-500 rounded-full border-4 border-white shadow-lg flex items-center justify-center">
                <div className="w-3 h-3 bg-white rounded-full"></div>
              </div>
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-green-500"></div>
            </div>
          </div>

          {/* Station Location Marker */}
          <div 
            className="absolute z-20"
            style={{ 
              top: '30%', 
              left: '35%', 
              transform: 'translate(-50%, -50%)' 
            }}
          >
            <div className="relative">
              <div className="w-8 h-8 bg-red-500 rounded-full border-4 border-white shadow-lg flex items-center justify-center">
                <div className="w-3 h-3 bg-white rounded-full"></div>
              </div>
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-red-500"></div>
            </div>
          </div>

          {/* Street patterns overlay to simulate map */}
          <div className="absolute inset-0">
            <svg width="100%" height="100%" className="opacity-30">
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#2563eb" strokeWidth="1"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
          </div>

          {/* Memphis text overlay */}
          <div className="absolute bottom-4 left-4 bg-white bg-opacity-90 px-2 py-1 rounded text-sm font-medium">
            Memphis
          </div>
        </div>
      </div>

      {/* Customer Information Card */}
      <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} mx-4 mt-4 rounded-lg border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} shadow-sm`}>
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <Avatar className="w-12 h-12">
                <AvatarImage src="" />
                <AvatarFallback className="bg-blue-500 text-white">
                  {order.customerName.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Cristopert Dastin
                </h3>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Tennessee
                </p>
              </div>
            </div>
            <div className="flex space-x-3">
              <Button size="sm" variant="outline" className="w-12 h-12 rounded-full p-0">
                <MessageCircleIcon className="w-5 h-5 text-green-600" />
              </Button>
              <Button size="sm" variant="outline" className="w-12 h-12 rounded-full p-0">
                <PhoneIcon className="w-5 h-5 text-green-600" />
              </Button>
            </div>
          </div>

          <div className="mb-4">
            <h4 className={`font-medium mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Your Delivery Time
            </h4>
            <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              Before 8:30 PM
            </p>
          </div>

          {/* Delivery Progress */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-4">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                    <div className="w-4 h-4 bg-white rounded-full"></div>
                  </div>
                  <div className="w-px h-8 bg-gray-300 mt-1"></div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 bg-green-500 rounded-sm flex items-center justify-center">
                    <div className="text-white text-xs">🚚</div>
                  </div>
                  <div className="w-px h-8 bg-gray-300 mt-1"></div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 bg-green-500 rounded-sm flex items-center justify-center">
                    <div className="text-white text-xs">⛽</div>
                  </div>
                  <div className="w-px h-8 bg-gray-300 mt-1"></div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <div className="w-4 h-4 bg-gray-400 rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Order</h4>
            <div className="flex justify-between">
              <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Pickup</span>
              <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Abc Station-Tennessee
              </span>
            </div>
            <div className="flex justify-between">
              <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Drop Off</span>
              <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Abc-Tennessee
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className={`fixed bottom-0 left-0 right-0 ${isDarkMode ? 'bg-gray-800' : 'bg-white'} border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} px-4 py-2 z-40`}>
        <div className="flex justify-around">
          <button 
            className="flex flex-col items-center py-2 px-4"
            onClick={() => setLocation('/agent-home')}
          >
            <img 
              src="/attached_assets/Frame 43 (1)_1754792677744.png" 
              alt="Home"
              className="w-10 h-10"
            />
          </button>
          <button 
            className="flex flex-col items-center py-2 px-4"
            onClick={() => setLocation('/agent-orders')}
          >
            <img 
              src="/attached_assets/Frame 44 (1)_1754792677744.png" 
              alt="My Orders"
              className="w-10 h-10"
            />
          </button>
          <button 
            className="flex flex-col items-center py-2 px-4"
            onClick={() => setLocation(`/track-customer/${orderId}`)}
          >
            <img 
              src="/attached_assets/Frame 45 (1)_1754792677743.png" 
              alt="Track Order"
              className="w-10 h-10"
            />
          </button>
          <button 
            className="flex flex-col items-center py-2 px-4"
            onClick={() => setLocation('/settings')}
          >
            <img 
              src="/attached_assets/Frame 46 (1)_1754792677729.png" 
              alt="Settings"
              className="w-10 h-10"
            />
          </button>
        </div>
      </div>
    </div>
  );
};