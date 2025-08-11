import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon, ClockIcon, CheckCircleIcon, TruckIcon, MapPinIcon } from "lucide-react";
import { ordersAPI } from "@/lib/api";

interface Order {
  id: string;
  stationId: string;
  fuelType: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  deliveryAddress: string;
  status: string;
  paymentMethod: string;
  createdAt: string;
  estimatedDeliveryTime?: string;
}

export const RealMyOrders = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { data: ordersData, isLoading } = useQuery({
    queryKey: ['user-orders'],
    queryFn: async () => {
      const response = await ordersAPI.getUserOrders();
      return response;
    },
  });

  const orders: Order[] = ordersData?.success ? ordersData.data.orders : [];

  const filteredOrders = orders.filter(order => {
    if (activeFilter === "all") return true;
    return order.status === activeFilter;
  });

  const formatPrice = (amount: number, currency: string): string => {
    const symbols: Record<string, string> = {
      'USD': '$', 'EUR': '€', 'GBP': '£', 'JPY': '¥',
      'IDR': 'Rp', 'SGD': 'S$'
    };
    const symbol = symbols[currency] || '$';
    
    if (currency === 'IDR') {
      return `${symbol}${(amount * 15000).toLocaleString()}`;
    } else if (currency === 'JPY') {
      return `${symbol}${Math.round(amount * 100)}`;
    }
    return `${symbol}${amount.toFixed(2)}`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-500" />;
      case 'confirmed':
        return <CheckCircleIcon className="w-5 h-5 text-blue-500" />;
      case 'in_progress':
        return <TruckIcon className="w-5 h-5 text-orange-500" />;
      case 'delivered':
      case 'completed':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      default:
        return <ClockIcon className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-yellow-600 bg-yellow-50';
      case 'confirmed':
        return 'text-blue-600 bg-blue-50';
      case 'in_progress':
        return 'text-orange-600 bg-orange-50';
      case 'delivered':
      case 'completed':
        return 'text-green-600 bg-green-50';
      case 'cancelled':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const handleOrderClick = (order: Order) => {
    if (order.status === 'in_progress' || order.status === 'confirmed') {
      setLocation(`/track-order/${order.id}`);
    } else if (order.status === 'completed' || order.status === 'delivered') {
      setLocation(`/rate-order/${order.id}`);
    }
  };

  const filters = [
    { key: "all", label: "All Orders" },
    { key: "pending", label: "Pending" },
    { key: "confirmed", label: "Confirmed" },
    { key: "in_progress", label: "In Progress" },
    { key: "completed", label: "Completed" }
  ];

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
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white px-4 py-3 border-b border-gray-100">
        <div className="flex space-x-2 overflow-x-auto">
          {filters.map((filter) => (
            <button
              key={filter.key}
              onClick={() => setActiveFilter(filter.key)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeFilter === filter.key
                  ? "bg-green-500 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-6">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-4 border border-gray-200 animate-pulse">
                <div className="flex items-center justify-between mb-3">
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  <div className="h-6 bg-gray-200 rounded-full w-20"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <button
                key={order.id}
                onClick={() => handleOrderClick(order)}
                className="w-full bg-white rounded-2xl p-4 border border-gray-200 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(order.status)}
                    <div>
                      <div className="font-semibold text-gray-900">Order #{order.id.slice(-6)}</div>
                      <div className="text-sm text-gray-600">
                        {new Date(order.createdAt).toLocaleDateString()} at{' '}
                        {new Date(order.createdAt).toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </div>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(order.status)}`}>
                    {order.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Fuel Type</span>
                    <span className="text-sm font-medium">{order.fuelType}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Quantity</span>
                    <span className="text-sm font-medium">{order.quantity}L</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Total Amount</span>
                    <span className="text-sm font-bold text-green-600">
                      {formatPrice(order.totalAmount, order.currency)}
                    </span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-sm text-gray-600">Delivery</span>
                    <span className="text-sm text-gray-900 text-right max-w-[200px]">
                      {order.deliveryAddress}
                    </span>
                  </div>
                </div>

                {(order.status === 'in_progress' || order.status === 'confirmed') && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-green-600">
                        {order.status === 'in_progress' ? 'Driver en route' : 'Order confirmed'}
                      </span>
                      <span className="text-sm text-blue-600 font-medium">
                        Track Order →
                      </span>
                    </div>
                  </div>
                )}

                {(order.status === 'completed' || order.status === 'delivered') && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-green-600">
                        Delivery completed
                      </span>
                      <span className="text-sm text-blue-600 font-medium">
                        Rate & Review →
                      </span>
                    </div>
                  </div>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <TruckIcon className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No orders found</h3>
            <p className="text-gray-600 mb-6">
              {activeFilter === "all" 
                ? "You haven't placed any orders yet." 
                : `No ${activeFilter} orders found.`}
            </p>
            <Button 
              onClick={() => setLocation("/home")}
              className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl"
            >
              Browse Fuel Stations
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};