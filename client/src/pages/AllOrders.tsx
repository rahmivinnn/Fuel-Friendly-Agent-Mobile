import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeftIcon, PhoneIcon, MessageCircleIcon } from "lucide-react";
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

export const AllOrders = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode } = useTheme();
  const queryClient = useQueryClient();
  const driverId = "04da6bf3-3082-41de-846e-0626fba2deb3"; // Ahmad Rizki

  // Fetch pending orders (New tab)
  const { data: pendingOrders = [], isLoading: loadingPending } = useQuery({
    queryKey: ['/api/agent/pending-orders'],
    queryFn: () => fetch('/api/agent/pending-orders').then(res => res.json()).then(data => data.data || []),
    refetchInterval: 5000,
  });

  // Fetch active orders
  const { data: activeOrders = [], isLoading: loadingActive } = useQuery({
    queryKey: ['/api/agent/driver-orders', driverId, 'active'],
    queryFn: () => fetch(`/api/agent/driver-orders/${driverId}?status=confirmed`).then(res => res.json()).then(data => data.data || []),
    refetchInterval: 5000,
  });

  // Fetch completed orders
  const { data: completedOrders = [], isLoading: loadingCompleted } = useQuery({
    queryKey: ['/api/agent/driver-orders', driverId, 'completed'],
    queryFn: () => fetch(`/api/agent/driver-orders/${driverId}?status=delivered`).then(res => res.json()).then(data => data.data || []),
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/agent/pending-orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/agent/driver-orders'] });
    }
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const handleAcceptOrder = (orderId: string) => {
    acceptOrderMutation.mutate(orderId);
  };

  const handleCancelOrder = (orderId: string) => {
    console.log('Cancel order:', orderId);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
      case 'confirmed':
      case 'in_progress':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200">Active</Badge>;
      case 'delivered':
      case 'completed':
        return <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">Completed</Badge>;
      case 'cancelled':
        return <Badge variant="secondary" className="bg-red-100 text-red-800 border-red-200">Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const renderOrderCard = (order: Order, showActions: boolean = false, isActive: boolean = false) => (
    <div key={order.id} className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} shadow-sm mb-3`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            Order #{order.id.slice(-3)}
          </h3>
          <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {formatDate(order.createdAt)}
          </p>
        </div>
        {getStatusBadge(order.status)}
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
          <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Pickup: {order.station?.name || 'Shell Station'}- {order.station?.city || 'Abc Town'}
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

      {showActions && (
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
      )}

      {isActive && (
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
      )}
    </div>
  );

  return (
    <div className={`w-full min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'} pb-20`}>
      {/* Header */}
      <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} px-4 py-4 border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setLocation('/agent-home')}
            className={`p-2 rounded-lg ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
          >
            <ArrowLeftIcon className={`w-6 h-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`} />
          </button>
          <h1 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            All Orders
          </h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 py-6">
        <Tabs defaultValue="new" className="w-full">
          <TabsList className={`grid w-full grid-cols-3 ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`}>
            <TabsTrigger 
              value="new" 
              className={`${isDarkMode ? 'data-[state=active]:bg-gray-700 data-[state=active]:text-white' : ''}`}
            >
              New
            </TabsTrigger>
            <TabsTrigger 
              value="active"
              className={`${isDarkMode ? 'data-[state=active]:bg-gray-700 data-[state=active]:text-white' : ''}`}
            >
              Active
            </TabsTrigger>
            <TabsTrigger 
              value="history"
              className={`${isDarkMode ? 'data-[state=active]:bg-gray-700 data-[state=active]:text-white' : ''}`}
            >
              History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="new" className="mt-6">
            {loadingPending ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading orders...</p>
              </div>
            ) : pendingOrders.length === 0 ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>No pending orders</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingOrders.map((order: Order) => renderOrderCard(order, true))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="active" className="mt-6">
            {loadingActive ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading active orders...</p>
              </div>
            ) : activeOrders.length === 0 ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>No active orders</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeOrders.map((order: Order) => renderOrderCard(order, false, true))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="mt-6">
            {loadingCompleted ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading completed orders...</p>
              </div>
            ) : completedOrders.length === 0 ? (
              <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <p className={`text-center ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>No completed orders</p>
              </div>
            ) : (
              <div className="space-y-3">
                {completedOrders.map((order: Order) => renderOrderCard(order))}
              </div>
            )}
          </TabsContent>
        </Tabs>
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
            onClick={() => setLocation(`/track-customer/sample`)}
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