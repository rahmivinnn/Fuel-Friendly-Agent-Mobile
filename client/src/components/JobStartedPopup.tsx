import { CheckCircleIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";

interface JobStartedPopupProps {
  isVisible: boolean;
  onClose: () => void;
  onTrackOrder: () => void;
  orderDetails?: {
    pickup: string;
    dropoff: string;
    orderType: string;
  };
}

export const JobStartedPopup = ({ 
  isVisible, 
  onClose, 
  onTrackOrder, 
  orderDetails 
}: JobStartedPopupProps): JSX.Element | null => {
  const { isDarkMode } = useTheme();

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className={`${isDarkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl p-6 w-full max-w-sm mx-4 relative`}>
        {/* Close Button */}
        <button 
          onClick={onClose}
          className={`absolute top-4 right-4 p-1 rounded-full ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
        >
          <XIcon className={`w-6 h-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`} />
        </button>

        {/* Success Icon */}
        <div className="flex justify-center mb-6 mt-4">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircleIcon className="w-12 h-12 text-green-600" />
          </div>
        </div>

        {/* Title */}
        <h2 className={`text-xl font-semibold text-center mb-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
          Job Started Successfully!
        </h2>

        {/* Description */}
        <p className={`text-center mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          Track your customer's location to ensure a smooth delivery!
        </p>

        {/* Order Details */}
        {orderDetails && (
          <div className="space-y-3 mb-6">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Pickup: {orderDetails.pickup}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Drop off: {orderDetails.dropoff}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Order type: {orderDetails.orderType}
              </p>
            </div>
          </div>
        )}

        {/* Track Order Button */}
        <Button 
          onClick={onTrackOrder}
          className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl"
        >
          Track Order
        </Button>
      </div>
    </div>
  );
};