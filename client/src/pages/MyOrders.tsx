import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon, ClockIcon, CheckCircleIcon, TruckIcon, StarIcon } from "lucide-react";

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

export const MyOrders = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [orders, setOrders] = useState<Order[]>([]);

  // Load orders from localStorage (in real app, would be from API)
  useEffect(() => {
    const savedOrders = localStorage.getItem('fuelFriendOrders');
    if (savedOrders) {
      const parsedOrders = JSON.parse(savedOrders).map((order: any) => ({
        ...order,
        createdAt: new Date(order.createdAt)
      }));
      setOrders(parsedOrders);
    }
  }, []);

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-500" />;
      case 'confirmed':
        return <CheckCircleIcon className="w-5 h-5 text-blue-500" />;
      case 'in_progress':
        return <TruckIcon className="w-5 h-5 text-orange-500" />;
      case 'delivered':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      case 'completed':
        return <StarIcon className="w-5 h-5 text-purple-500" />;
    }
  };

  const getStatusText = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return 'Order Pending';
      case 'confirmed':
        return 'Order Confirmed';
      case 'in_progress':
        return 'Delivery in Progress';
      case 'delivered':
        return 'Delivered';
      case 'completed':
        return 'Completed';
    }
  };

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

  return (
    <div className="relative w-full min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-4">
        <div className="flex items-center">
          <button 
            onClick={() => setLocation("/home")}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors mr-3"
          >
            <ArrowLeftIcon className="w-6 h-6 text-gray-600" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">My Orders</h1>
          <div className="ml-auto text-sm text-gray-500">
            {orders.length} total orders
          </div>
        </div>
      </div>

      {/* Orders List */}
      <div className="px-4 py-4">
        {orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4">
                  {/* Order Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(order.status)}
                      <span className="font-semibold text-gray-900">{getStatusText(order.status)}</span>
                    </div>
                    <div className="text-xs text-gray-500">
                      {order.createdAt.toLocaleDateString()} • {order.createdAt.toLocaleTimeString()}
                    </div>
                  </div>

                  {/* Order Details */}
                  <div className="border border-gray-100 rounded-xl p-3 mb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-1">{order.stationName}</h3>
                        <p className="text-sm text-gray-600">{order.fuelType} • {order.quantity} gallons</p>
                        <p className="text-xs text-gray-500">{order.deliveryAddress}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">
                          {formatPrice(order.totalPrice, order.currency)}
                        </div>
                        <div className="text-xs text-gray-500">Total</div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    <Button 
                      onClick={() => setLocation(`/track-order/${order.id}`)}
                      className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-xl text-sm"
                    >
                      🚚 Track Order
                    </Button>
                    {order.status === 'completed' && (
                      <Button 
                        onClick={() => setLocation(`/rate-order/${order.id}`)}
                        className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-white py-2 rounded-xl text-sm"
                      >
                        ⭐ Rate Experience
                      </Button>
                    )}
                    {(order.status === 'pending' || order.status === 'confirmed') && (
                      <Button 
                        onClick={() => {
                          if (confirm('Are you sure you want to cancel this order?')) {
                            // Cancel order logic
                            const updatedOrders = orders.filter(o => o.id !== order.id);
                            setOrders(updatedOrders);
                            localStorage.setItem('fuelFriendOrders', JSON.stringify(updatedOrders));
                          }
                        }}
                        className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-xl text-sm"
                      >
                        ❌ Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <TruckIcon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Orders Yet</h3>
            <p className="text-gray-600 mb-6">Start by ordering fuel from nearby stations</p>
            <Button 
              onClick={() => setLocation("/home")}
              className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl"
            >
              🔍 Find Fuel Stations
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};