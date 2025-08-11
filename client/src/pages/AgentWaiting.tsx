import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BellIcon, SlidersHorizontalIcon, MapPinIcon, ClockIcon, SunIcon, MoonIcon, PhoneIcon, MessageCircleIcon, CheckCircleIcon, TruckIcon } from "lucide-react";
import { BottomNavigation } from "@/components/BottomNavigation";
import logoImage from "@assets/Layer_1_1754633941631.png";
import agentImage from "@assets/ChatGPT_Image_Aug_8__2025__01_48_01_PM-removebg-preview_1754635747236.png";
import fuelStationImage from "@assets/stack (1)_1754654301894.png";
import priceIcon from "@assets/solar_tag-price-bold_1754653793639.png";
import locationIcon from "@assets/ic-mingcute_location-fill_1754653814484.png";
import starIcon from "@assets/line-md_star-filled_1754653796856.png";

interface IncomingOrder {
  id: string;
  customerName: string;
  fuelType: string;
  quantity: number;
  totalPrice: number;
  currency: string;
  customerDistance: string;
  estimatedArrival: string;
  customerAvatar: string;
  deliveryAddress: string;
}

export const AgentWaiting = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [acceptedOrders, setAcceptedOrders] = useState<IncomingOrder[]>([]);
  const [agentStatus, setAgentStatus] = useState<'waiting' | 'busy'>('waiting');
  const queryClient = useQueryClient();

  // Use real driver ID from database - in real app this would come from auth
  const driverId = "04da6bf3-3082-41de-846e-0626fba2deb3"; // Ahmad Rizki

  // Mock agent data
  const agentInfo = {
    name: "Ahmad Rahman",
    rating: 4.9,
    completedOrders: 127,
    stationName: "Shell Station Downtown",
    stationAddress: "Jl. Sudirman No. 123, Jakarta",
    avatar: "👨🏽",
    phone: "+62 812-3456-7890"
  };

  // Fetch pending orders from backend
  const { data: pendingOrders = [], isLoading: loadingOrders, refetch: refetchOrders } = useQuery({
    queryKey: ['/api/agent/pending-orders'],
    queryFn: () => fetch('/api/agent/pending-orders').then(res => res.json()).then(data => data.data || []),
    refetchInterval: 5000, // Refetch every 5 seconds for real-time updates
  });

  // Fetch driver stats
  const { data: driverStats } = useQuery({
    queryKey: ['/api/agent/driver-stats', driverId],
    queryFn: () => fetch(`/api/agent/driver-stats/${driverId}`).then(res => res.json()).then(data => data.data || {}),
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Accept order mutation
  const acceptOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await fetch(`/api/agent/accept-order/${orderId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driverId })
      });
      if (!response.ok) throw new Error('Failed to accept order');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/agent/pending-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/agent/driver-stats'] });
    }
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Convert backend order format to component format
  const incomingOrders: IncomingOrder[] = pendingOrders.map((order: any) => ({
    id: order.id,
    customerName: order.customerName || "Customer",
    fuelType: order.fuelType,
    quantity: order.quantity,
    totalPrice: order.totalAmount,
    currency: order.currency,
    customerDistance: "2.3 km", // Would calculate from lat/lng in real app
    estimatedArrival: "15 min",
    customerAvatar: "👤",
    deliveryAddress: order.deliveryAddress
  }));

  const handleAcceptOrder = (order: IncomingOrder) => {
    acceptOrderMutation.mutate(order.id);
    setAcceptedOrders(prev => [...prev, order]);
    setAgentStatus('busy');
  };

  const handleDeclineOrder = (orderId: string) => {
    // In real app, you might want to track declined orders
    console.log('Order declined:', orderId);
  };

  const handleCompleteOrder = (orderId: string) => {
    setAcceptedOrders(prev => prev.filter(o => o.id !== orderId));
    if (acceptedOrders.length === 1) {
      setAgentStatus('waiting');
    }
  };

  const formatCurrency = (amount: number, currency: string = "IDR") => {
    if (currency === "IDR") {
      return `Rp ${amount.toLocaleString('id-ID')}`;
    }
    return `${currency} ${amount.toLocaleString()}`;
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  return (
    <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} transition-colors duration-200`}>
      {/* Header */}
      <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} p-4 shadow-sm border-b transition-colors duration-200`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoImage} alt="FuelFriend" className="h-8 w-auto" />
            <div>
              <h1 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                Fuel Agent
              </h1>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                {formatTime(currentTime)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={toggleDarkMode} className={`p-2 rounded-full ${isDarkMode ? 'bg-gray-700 text-yellow-400' : 'bg-gray-100 text-gray-600'}`}>
              {isDarkMode ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
            </button>
            <BellIcon className={`w-6 h-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`} />
          </div>
        </div>
      </div>

      {/* Agent Status Card */}
      <div className="p-4">
        <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm transition-colors duration-200`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-400 rounded-full flex items-center justify-center">
                <span className="text-2xl">{agentInfo.avatar}</span>
              </div>
              <div>
                <h2 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {agentInfo.name}
                </h2>
                <div className="flex items-center gap-2">
                  <img src={starIcon} alt="Rating" className="w-4 h-4" />
                  <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {agentInfo.rating} • {agentInfo.completedOrders} orders
                  </span>
                </div>
              </div>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${
              agentStatus === 'waiting' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-orange-100 text-orange-800'
            }`}>
              {agentStatus === 'waiting' ? 'Available' : 'Busy'}
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <img src={locationIcon} alt="Location" className="w-4 h-4" />
              <div>
                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {agentInfo.stationName}
                </p>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  {agentInfo.stationAddress}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Incoming Orders Section */}
      {incomingOrders.length > 0 && (
        <div className="px-4 pb-4">
          <h3 className={`text-lg font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Incoming Orders ({incomingOrders.length})
          </h3>
          {incomingOrders.map((order) => (
            <div key={order.id} className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm mb-3 transition-colors duration-200`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-400 rounded-full flex items-center justify-center">
                    <span className="text-lg">{order.customerAvatar}</span>
                  </div>
                  <div>
                    <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      {order.customerName}
                    </h4>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {order.customerDistance} • ETA {order.estimatedArrival}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    {formatCurrency(order.totalPrice, order.currency)}
                  </p>
                  <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {order.quantity}L {order.fuelType}
                  </p>
                </div>
              </div>
              
              <div className="mb-3">
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Delivery to: {order.deliveryAddress}
                </p>
              </div>
              
              <div className="flex gap-3">
                <Button
                  onClick={() => handleDeclineOrder(order.id)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 rounded-lg"
                >
                  Decline
                </Button>
                <Button
                  onClick={() => handleAcceptOrder(order)}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg"
                >
                  Accept Order
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Orders Section */}
      {acceptedOrders.length > 0 && (
        <div className="px-4 pb-4">
          <h3 className={`text-lg font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Active Orders ({acceptedOrders.length})
          </h3>
          {acceptedOrders.map((order) => (
            <div key={order.id} className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm mb-3 transition-colors duration-200`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-400 rounded-full flex items-center justify-center">
                    <span className="text-lg">{order.customerAvatar}</span>
                  </div>
                  <div>
                    <h4 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                      {order.customerName}
                    </h4>
                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {order.quantity}L {order.fuelType}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    {formatCurrency(order.totalPrice, order.currency)}
                  </p>
                  <div className="px-2 py-1 bg-orange-100 text-orange-800 rounded text-xs font-medium">
                    In Progress
                  </div>
                </div>
              </div>
              
              <div className="mb-3">
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Delivery to: {order.deliveryAddress}
                </p>
              </div>
              
              <div className="flex gap-3">
                <Button
                  onClick={() => setLocation('/call')}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg flex items-center justify-center gap-2"
                >
                  <PhoneIcon className="w-4 h-4" />
                  Call Customer
                </Button>
                <Button
                  onClick={() => setLocation('/message')}
                  className="flex-1 bg-purple-500 hover:bg-purple-600 text-white py-2 rounded-lg flex items-center justify-center gap-2"
                >
                  <MessageCircleIcon className="w-4 h-4" />
                  Message
                </Button>
                <Button
                  onClick={() => handleCompleteOrder(order.id)}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg flex items-center justify-center gap-2"
                >
                  <CheckCircleIcon className="w-4 h-4" />
                  Complete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State - When no orders */}
      {incomingOrders.length === 0 && acceptedOrders.length === 0 && (
        <div className="px-4 flex flex-col items-center justify-center mt-8">
          <div className="w-32 h-32 bg-gray-200 rounded-full flex items-center justify-center mb-6">
            <img src={fuelStationImage} alt="Fuel Station" className="w-16 h-16" />
          </div>
          <h3 className={`text-xl font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Waiting for Customers
          </h3>
          <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} mb-4`}>
            You're ready to serve! New fuel delivery orders will appear here.
          </p>
          <div className="flex items-center gap-2 text-green-500">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium">Online & Available</span>
          </div>
        </div>
      )}

      {/* Bottom Statistics */}
      <div className="p-4 mt-auto pb-20">
        <div className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm transition-colors duration-200`}>
          <h4 className={`font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Today's Summary
          </h4>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>8</p>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Orders</p>
            </div>
            <div className="text-center">
              <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                {formatCurrency(850000)}
              </p>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Earnings</p>
            </div>
            <div className="text-center">
              <p className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>4.9</p>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Rating</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNavigation activeTab="home" />
    </div>
  );
};