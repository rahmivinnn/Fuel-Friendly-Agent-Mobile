import { useState, useEffect } from "react";
import { Bell, X, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { formatPrice } from "@/utils/currency";

interface Order {
  id: string;
  customerName: string;
  fuelType: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  deliveryAddress: string;
  scheduledTime: string;
  estimatedDeliveryTime: string;
  specialInstructions?: string;
  station: {
    name: string;
    address: string;
  };
}

interface OrderNotificationProps {
  order: Order | null;
  onAccept: (orderId: string) => void;
  onDecline: (orderId: string) => void;
  onClose: () => void;
  isVisible: boolean;
}

export const OrderNotification = ({ 
  order, 
  onAccept, 
  onDecline, 
  onClose, 
  isVisible 
}: OrderNotificationProps): JSX.Element | null => {
  const { isDarkMode } = useTheme();
  const [timeLeft, setTimeLeft] = useState(30); // 30 seconds to respond
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!isVisible || !order) return;

    setTimeLeft(30);
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeout(() => onDecline(order.id), 0); // Use setTimeout to avoid state update during render
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isVisible, order, onDecline]);

  if (!isVisible || !order) return null;

  // Use the formatPrice utility function for worldwide currency support

  return (
    <div className="fixed top-0 left-0 right-0 z-50 animate-slide-down">
      {/* Apple-style clean white notification */}
      <div 
        className={`mx-4 mt-4 rounded-2xl backdrop-blur-xl border ${
          isDarkMode 
            ? 'bg-gray-900/95 border-gray-700 text-white' 
            : 'bg-white/95 border-gray-200 text-gray-900'
        } overflow-hidden`}
        style={{
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.2), 0 8px 25px rgba(0, 0, 0, 0.1)',
        }}
      >
        {/* Clean Header */}
        <div className={`flex items-center justify-between p-5 ${isDarkMode ? 'bg-gray-800/50' : 'bg-gray-50/50'}`}>
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${isDarkMode ? 'bg-green-600' : 'bg-green-500'}`}>
                <img 
                  src="/attached_assets/Frame 43 (1)_1754789640222.png" 
                  alt="New Fuel Order"
                  className="w-12 h-12"
                />
              </div>

            </div>
            <div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Time to respond: {timeLeft} seconds
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className={`p-2 rounded-full transition-all duration-200 ${
              isDarkMode 
                ? 'hover:bg-gray-700 text-gray-400 hover:text-white' 
                : 'hover:bg-gray-200 text-gray-500 hover:text-gray-700'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Order Summary */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                isDarkMode ? 'bg-green-600/20 text-green-400' : 'bg-green-100 text-green-700'
              }`}>
                {order.fuelType.toUpperCase()} • {order.quantity}L
              </div>
              <div className="text-xl font-bold">
                {formatPrice(order.totalAmount, order.currency)}
              </div>
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className={`text-sm font-medium px-3 py-1 rounded-full transition-colors ${
                isDarkMode 
                  ? 'text-green-400 hover:bg-green-600/20' 
                  : 'text-green-600 hover:bg-green-50'
              }`}
            >
              {isExpanded ? 'Less ↑' : 'Details ↓'}
            </button>
          </div>

          {/* Station Info */}
          <div className={`p-3 rounded-xl ${isDarkMode ? 'bg-gray-800/50' : 'bg-gray-50'}`}>
            <div className="text-sm font-medium">{order.station.name}</div>
            <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              {order.station.address}
            </div>
          </div>
        </div>

        {/* Expandable Details */}
        {isExpanded && (
          <div className="px-5 pb-4">
            <div className={`p-4 rounded-xl space-y-3 ${isDarkMode ? 'bg-gray-800/50' : 'bg-gray-50'}`}>
              <div className="flex items-start space-x-3">
                <MapPin className={`w-5 h-5 mt-0.5 flex-shrink-0 ${isDarkMode ? 'text-green-400' : 'text-green-500'}`} />
                <div>
                  <div className="font-medium text-sm">Delivery Address</div>
                  <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {order.deliveryAddress}
                  </div>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <Clock className={`w-5 h-5 mt-0.5 flex-shrink-0 ${isDarkMode ? 'text-green-400' : 'text-green-500'}`} />
                <div>
                  <div className="font-medium text-sm">Scheduled Time</div>
                  <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {new Date(order.scheduledTime).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>
              </div>

              {order.specialInstructions && (
                <div className="flex items-start space-x-3">
                  <div className={`w-5 h-5 mt-0.5 flex-shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                    isDarkMode ? 'bg-green-600 text-white' : 'bg-green-500 text-white'
                  }`}>
                    i
                  </div>
                  <div>
                    <div className="font-medium text-sm">Special Instructions</div>
                    <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {order.specialInstructions}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="p-5 pt-0 space-y-3">
          <div className="flex space-x-3">
            <Button
              onClick={() => onAccept(order.id)}
              className={`flex-1 py-4 text-white font-semibold rounded-xl transition-all transform hover:scale-105 ${
                isDarkMode 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'bg-green-500 hover:bg-green-600'
              }`}
            >
              Accept Order
            </Button>
            <Button
              onClick={() => onDecline(order.id)}
              variant="outline"
              className={`flex-1 py-4 font-semibold rounded-xl transition-all ${
                isDarkMode 
                  ? 'border-gray-600 text-gray-300 hover:bg-gray-800' 
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Decline
            </Button>
          </div>
          
          {/* Elegant countdown indicator */}
          <div className="flex items-center space-x-2">
            <div className={`flex-1 h-1 rounded-full ${isDarkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
              <div 
                className={`h-1 rounded-full transition-all duration-1000 ease-linear ${
                  timeLeft > 10 
                    ? (isDarkMode ? 'bg-green-500' : 'bg-green-500')
                    : 'bg-red-500'
                }`}
                style={{ width: `${(timeLeft / 30) * 100}%` }}
              ></div>
            </div>
            <div className={`text-xs font-mono px-2 py-1 rounded-full ${
              timeLeft > 10 
                ? (isDarkMode ? 'bg-green-600/20 text-green-400' : 'bg-green-100 text-green-600')
                : 'bg-red-100 text-red-600'
            }`}>
              {timeLeft}s
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Add custom CSS animation
let styleElement = document.getElementById('order-notification-styles');
if (!styleElement) {
  styleElement = document.createElement('style');
  styleElement.id = 'order-notification-styles';
  styleElement.textContent = `
    @keyframes slide-down {
      from {
        transform: translateY(-100%);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
    
    .animate-slide-down {
      animation: slide-down 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }
  `;
  document.head.appendChild(styleElement);
}