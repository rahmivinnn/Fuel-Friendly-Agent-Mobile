import { useLocation } from "wouter";
import { useTheme } from "@/contexts/ThemeContext";
import { Home, Calendar, MapPin, Settings } from "lucide-react";

interface BottomNavigationProps {
  activeTab: 'home' | 'orders' | 'track' | 'settings';
}

export const BottomNavigation = ({ activeTab }: BottomNavigationProps): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode } = useTheme();



  return (
    <div className={`fixed bottom-0 left-0 right-0 ${isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-100'} border-t transition-colors duration-200 z-50`}>
      <div className="flex justify-around items-center max-w-lg mx-auto px-4 py-2.5">
        {/* Home */}
        <button 
          onClick={() => setLocation('/agent-home')}
          className="flex items-center justify-center p-3 transition-all duration-200"
        >
          <div className={`relative flex items-center justify-center w-9 h-9 transition-all duration-200 ${
            activeTab === 'home' 
              ? 'transform scale-105' 
              : 'opacity-75 hover:opacity-100'
          }`}>
            <Home className={`w-7 h-7 ${
              activeTab === 'home' 
                ? 'text-green-500' 
                : isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`} />
          </div>

        </button>

        {/* My Orders */}
        <button 
          onClick={() => setLocation('/agent-orders')}
          className="flex items-center justify-center p-3 transition-all duration-200"
        >
          <div className={`relative flex items-center justify-center w-9 h-9 transition-all duration-200 ${
            activeTab === 'orders' 
              ? 'transform scale-105' 
              : 'opacity-75 hover:opacity-100'
          }`}>
            <Calendar className={`w-7 h-7 ${
              activeTab === 'orders' 
                ? 'text-green-500' 
                : isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`} />
          </div>

        </button>

        {/* Track Order */}
        <button 
          onClick={() => setLocation('/track-customer/sample')}
          className="flex items-center justify-center p-3 transition-all duration-200"
        >
          <div className={`relative flex items-center justify-center w-9 h-9 transition-all duration-200 ${
            activeTab === 'track' 
              ? 'transform scale-105' 
              : 'opacity-75 hover:opacity-100'
          }`}>
            <MapPin className={`w-7 h-7 ${
              activeTab === 'track' 
                ? 'text-green-500' 
                : isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`} />
          </div>

        </button>

        {/* Settings */}
        <button 
          onClick={() => setLocation('/settings')}
          className="flex items-center justify-center p-3 transition-all duration-200"
        >
          <div className={`relative flex items-center justify-center w-9 h-9 transition-all duration-200 ${
            activeTab === 'settings' 
              ? 'transform scale-105' 
              : 'opacity-75 hover:opacity-100'
          }`}>
            <Settings className={`w-7 h-7 ${
              activeTab === 'settings' 
                ? 'text-green-500' 
                : isDarkMode ? 'text-gray-400' : 'text-gray-600'
            }`} />
          </div>

        </button>
      </div>
    </div>
  );
};