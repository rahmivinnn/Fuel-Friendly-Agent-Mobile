import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { ChevronLeftIcon } from "lucide-react";
import { BottomNavigation } from "@/components/BottomNavigation";

interface Order {
  id: string;
  customerName: string;
  fuelType: string;
  quantity: number;
  totalPrice: number;
  currency: string;
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: string;
  deliveryAddress: string;
  distance: string;
}

export const AgentOrders = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode } = useTheme();
  const [selectedTab, setSelectedTab] = useState<'pending' | 'completed'>('pending');

  const pendingOrders: Order[] = [
    {
      id: "ORD-001",
      customerName: "John Doe",
      fuelType: "Premium",
      quantity: 30,
      totalPrice: 450000,
      currency: "IDR",
      status: "accepted",
      createdAt: "2 hours ago",
      deliveryAddress: "Jl. Thamrin No. 45",
      distance: "2.3 km"
    },
    {
      id: "ORD-002", 
      customerName: "Sarah Wilson",
      fuelType: "Regular",
      quantity: 25,
      totalPrice: 350000,
      currency: "IDR",
      status: "in_progress",
      createdAt: "1 hour ago",
      deliveryAddress: "Jl. Sudirman No. 123",
      distance: "1.8 km"
    }
  ];

  const completedOrders: Order[] = [
    {
      id: "ORD-003",
      customerName: "Mike Chen",
      fuelType: "Diesel",
      quantity: 40,
      totalPrice: 520000,
      currency: "IDR",
      status: "completed",
      createdAt: "3 hours ago",
      deliveryAddress: "Jl. Casablanca No. 67",
      distance: "3.1 km"
    },
    {
      id: "ORD-004",
      customerName: "Lisa Johnson",
      fuelType: "Premium",
      quantity: 35,
      totalPrice: 525000,
      currency: "IDR",
      status: "completed",
      createdAt: "5 hours ago",
      deliveryAddress: "Jl. Kuningan No. 89",
      distance: "2.7 km"
    }
  ];

  const formatCurrency = (amount: number, currency: string = "IDR") => {
    if (currency === "IDR") {
      return `Rp ${amount.toLocaleString('id-ID')}`;
    }
    return `${currency} ${amount.toLocaleString()}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'accepted': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-orange-100 text-orange-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'in_progress': return 'In Progress';
      case 'completed': return 'Completed';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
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
            All Orders
          </h1>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="p-4">
        <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-lg p-1 flex transition-colors duration-200`}>
          <button
            onClick={() => setSelectedTab('pending')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              selectedTab === 'pending'
                ? 'bg-green-500 text-white'
                : `${isDarkMode ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`
            }`}
          >
            Pending ({pendingOrders.length})
          </button>
          <button
            onClick={() => setSelectedTab('completed')}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              selectedTab === 'completed'
                ? 'bg-green-500 text-white'
                : `${isDarkMode ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-900'}`
            }`}
          >
            Completed ({completedOrders.length})
          </button>
        </div>
      </div>

      {/* Orders List */}
      <div className="px-4 pb-20">
        {(selectedTab === 'pending' ? pendingOrders : completedOrders).map((order) => (
          <div key={order.id} className={`${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-4 border shadow-sm mb-3 transition-colors duration-200`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className={`font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {order.id}
                </h3>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  {order.customerName} • {order.createdAt}
                </p>
              </div>
              <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                {getStatusText(order.status)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-3">
              <div>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Fuel Type</p>
                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{order.fuelType}</p>
              </div>
              <div>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Quantity</p>
                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{order.quantity}L</p>
              </div>
              <div>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Total Price</p>
                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  {formatCurrency(order.totalPrice, order.currency)}
                </p>
              </div>
              <div>
                <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Distance</p>
                <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{order.distance}</p>
              </div>
            </div>

            <div className="mb-3">
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Delivery Address</p>
              <p className={`font-medium ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{order.deliveryAddress}</p>
            </div>

            {selectedTab === 'pending' && (
              <div className="flex gap-3">
                <Button
                  onClick={() => setLocation('/agent-track')}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg"
                >
                  Track Customer
                </Button>
                {order.status === 'in_progress' && (
                  <Button
                    onClick={() => setLocation('/message')}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 rounded-lg"
                  >
                    Message
                  </Button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Bottom Navigation */}
      <BottomNavigation activeTab="orders" />
    </div>
  );
};