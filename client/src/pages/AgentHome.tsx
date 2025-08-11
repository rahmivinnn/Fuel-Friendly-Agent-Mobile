import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BellIcon, MapPinIcon, ClockIcon, PhoneIcon, MessageCircleIcon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { JobStartedPopup } from "@/components/JobStartedPopup";
import { OrderNotification } from "@/components/OrderNotification";
import { useWebSocket } from "@/hooks/useWebSocket";
import { formatPrice, getCurrencyName } from "@/utils/currency";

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

export const AgentHome = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode } = useTheme();
  const queryClient = useQueryClient();
  const driverId = "04da6bf3-3082-41de-846e-0626fba2deb3"; // Ahmad Rizki
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [acceptedOrder, setAcceptedOrder] = useState<Order | null>(null);
  const [notificationOrder, setNotificationOrder] = useState<Order | null>(null);
  const [showNotification, setShowNotification] = useState(false);

  // WebSocket connection for real-time notifications
  const { isConnected, sendMessage } = useWebSocket('/ws', {
    onMessage: (message) => {
      console.log('📥 WebSocket message received:', message);
      if (message.type === 'new_order') {
        console.log('🎯 New order notification:', message.data);
        setNotificationOrder(message.data);
        setShowNotification(true);
        console.log('✅ Notification state set to visible');
        
        // Play notification sound (optional)
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('New Fuel Order', {
            body: `${message.data.fuelType} - ${message.data.quantity}L`,
            icon: '/favicon.ico'
          });
        }
      } else if (message.type === 'order_accepted') {
        setShowSuccessPopup(true);
        setAcceptedOrder(notificationOrder);
        setShowNotification(false);
        // Refresh order data
        queryClient.invalidateQueries({ queryKey: ['/api/agent/confirmed-orders'] });
      }
    },
    onOpen: () => {
      console.log('🔌 WebSocket connected, registering agent:', driverId);
      // Register as agent
      sendMessage({
        type: 'register_agent',
        data: { agentId: driverId }
      });
      
      // Request notification permission
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }
  });

  const handleAcceptOrder = (orderId: string) => {
    sendMessage({
      type: 'order_response',
      data: { orderId, action: 'accept' }
    });
  };

  const handleDeclineOrder = (orderId: string) => {
    sendMessage({
      type: 'order_response',
      data: { orderId, action: 'decline' }
    });
    setShowNotification(false);
  };

  const handleCloseNotification = () => {
    setShowNotification(false);
  };

  // Fetch pending orders
  const { data: pendingOrders = [], isLoading: loadingPending } = useQuery({
    queryKey: ['/api/agent/pending-orders'],
    queryFn: () => fetch('/api/agent/pending-orders').then(res => res.json()).then(data => data.data || []),
    refetchInterval: 5000,
  });

  // Fetch driver's active orders
  const { data: activeOrders = [], isLoading: loadingActive } = useQuery({
    queryKey: ['/api/agent/driver-orders', driverId],
    queryFn: () => fetch(`/api/agent/driver-orders/${driverId}?status=confirmed`).then(res => res.json()).then(data => data.data || []),
    refetchInterval: 5000,
  });

  // Fetch driver stats
  const { data: driverStats } = useQuery({
    queryKey: ['/api/agent/driver-stats', driverId],
    queryFn: () => fetch(`/api/agent/driver-stats/${driverId}`).then(res => res.json()).then(data => data.data || {}),
    refetchInterval: 30000,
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
    onSuccess: (data, orderId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/agent/pending-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/agent/driver-orders'] });
      
      // Find the accepted order and show success popup
      const acceptedOrderData = pendingOrders.find((order: Order) => order.id === orderId);
      if (acceptedOrderData) {
        setAcceptedOrder(acceptedOrderData);
        setShowSuccessPopup(true);
      }
    }
  });

  const formatCurrency = (amount: number) => {
    return `Rp ${amount.toLocaleString('id-ID')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };



  const handleCancelOrder = (orderId: string) => {
    // In real app, would implement cancel functionality
    console.log('Cancel order:', orderId);
  };

  return (
    <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} pb-20`}>
      {/* Header */}
      <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} px-4 py-6 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Avatar className="w-12 h-12">
              <AvatarImage src="" />
              <AvatarFallback className="bg-blue-500 text-white">SH</AvatarFallback>
            </Avatar>
            <div>
              <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Hello!</p>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                {driverStats?.driver?.fullName || 'Shah Hussain'}
              </p>
            </div>
          </div>
          <BellIcon className={`w-6 h-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`} />
        </div>
      </div>

      <div className="px-6 py-8 space-y-8">
        {/* Order Requests Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Order Requests
            </h2>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setLocation('/agent-orders')}
              className="text-green-600 hover:text-green-700"
            >
              See all
            </Button>
          </div>

          <div className="space-y-4">
            {loadingPending ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl p-6 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading orders...</p>
              </div>
            ) : pendingOrders.length === 0 ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl p-6 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>No pending orders</p>
              </div>
            ) : (
              pendingOrders.slice(0, 2).map((order: Order) => (
                <div key={order.id} className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} shadow-sm`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                        Order #{order.id.slice(-3)}
                      </h3>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-200">
                      Pending
                    </Badge>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Pickup: {order.station?.name || 'Shell Station'}- Abc Town
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Drop off: {order.deliveryAddress}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Order type: {order.fuelType === 'gasoline' ? 'Fuel' : order.fuelType} delivery
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1"
                      onClick={() => handleCancelOrder(order.id)}
                    >
                      Cancel Request
                    </Button>
                    <Button 
                      size="sm" 
                      className="flex-1 bg-green-600 hover:bg-green-700"
                      onClick={() => handleAcceptOrder(order.id)}
                      disabled={acceptOrderMutation.isPending}
                    >
                      Accept Request
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Current Orders Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              Current orders
            </h2>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setLocation('/agent-orders')}
              className="text-green-600 hover:text-green-700"
            >
              See all
            </Button>
          </div>

          <div className="space-y-3">
            {loadingActive ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading active orders...</p>
              </div>
            ) : activeOrders.length === 0 ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>No active orders</p>
              </div>
            ) : (
              activeOrders.map((order: Order) => (
                <div key={order.id} className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} shadow-sm`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                        Order #{order.id.slice(-3)}
                      </h3>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200">
                      Active
                    </Badge>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Pickup: {order.station?.name || 'Shell Station'}- Tennessee
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Drop off: {order.deliveryAddress}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Order type: {order.fuelType === 'gasoline' ? 'Fuel' : order.fuelType}
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-3">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1"
                    >
                      <PhoneIcon className="w-4 h-4 mr-2" />
                      Call
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1"
                    >
                      <MessageCircleIcon className="w-4 h-4 mr-2" />
                      Message
                    </Button>
                    <Button 
                      size="sm" 
                      className="flex-1 bg-green-600 hover:bg-green-700"
                      onClick={() => setLocation(`/track-customer/${order.id}`)}
                    >
                      Track Customer
                    </Button>
                  </div>
                </div>
              ))
            )}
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
              onError={(e) => {
                console.log("Icon load failed, trying backup");
                e.currentTarget.src = "/attached_assets/Frame 43 (1)_1754789640222.png";
              }}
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
              onError={(e) => {
                console.log("Icon load failed, trying backup");
                e.currentTarget.src = "/attached_assets/Frame 44 (1)_1754789640222.png";
              }}
            />
          </button>
          <button 
            className="flex flex-col items-center py-2 px-4"
            onClick={() => setLocation(`/track-customer/${activeOrders.length > 0 ? activeOrders[0].id : 'sample'}`)}
          >
            <img 
              src="/attached_assets/Frame 45 (1)_1754792677743.png" 
              alt="Track Order"
              className="w-10 h-10"
              onError={(e) => {
                console.log("Icon load failed, trying backup");
                e.currentTarget.src = "/attached_assets/Frame 45 (1)_1754789640221.png";
              }}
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
              onError={(e) => {
                console.log("Icon load failed, trying backup");
                e.currentTarget.src = "/attached_assets/Frame 46 (1)_1754789640195.png";
              }}
            />
          </button>
        </div>
      </div>

      {/* Real-time Order Notification */}
      <OrderNotification
        order={notificationOrder}
        onAccept={handleAcceptOrder}
        onDecline={handleDeclineOrder}
        onClose={handleCloseNotification}
        isVisible={showNotification}
      />



      {/* Success Popup */}
      <JobStartedPopup 
        isVisible={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        onTrackOrder={() => {
          setShowSuccessPopup(false);
          if (acceptedOrder) {
            setLocation(`/track-customer/${acceptedOrder.id}`);
          }
        }}
        orderDetails={acceptedOrder ? {
          pickup: `${acceptedOrder.station?.name || 'Shell Station'}- Abc Town`,
          dropoff: `${acceptedOrder.station?.name || 'Shell Station'}- Abc Town`,
          orderType: `${acceptedOrder.fuelType === 'gasoline' ? 'Fuel' : acceptedOrder.fuelType} delivery`
        } : undefined}
      />
    </div>
  );
};