import { useLocation } from "wouter";
import { ChevronLeftIcon, MessageCircleIcon, PhoneIcon } from "lucide-react";

export const TrackOrderFull = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const handleBack = () => {
    setLocation("/track-order");
  };

  const handleContact = (type: "message" | "call") => {
    // TODO: Implement contact functionality
    console.log(`Contact via ${type}`);
  };

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4 bg-white/90 backdrop-blur-sm">
        <button onClick={handleBack}>
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Track Your Order</h1>
        <div className="w-6 h-6"></div>
      </div>

      {/* Full Screen Map */}
      <div className="w-full h-screen bg-gradient-to-br from-blue-100 via-green-50 to-blue-100 relative overflow-hidden">
        {/* Map background */}
        <div className="absolute inset-0 opacity-60">
          <div className="w-full h-full bg-blue-50"></div>
        </div>
        
        {/* Map grid */}
        <svg className="absolute inset-0 w-full h-full opacity-30">
          <defs>
            <pattern id="fullMapGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#94a3b8" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#fullMapGrid)" />
        </svg>

        {/* Map labels */}
        <div className="absolute top-20 left-6 text-sm text-gray-700 font-medium bg-white/90 px-3 py-1 rounded-lg">
          Downtown Memphis
        </div>
        <div className="absolute top-32 right-8 text-sm text-gray-700 font-medium bg-white/90 px-3 py-1 rounded-lg">
          Wilson Ave
        </div>
        <div className="absolute bottom-40 left-8 text-sm text-gray-700 font-medium bg-white/90 px-3 py-1 rounded-lg">
          Midtown
        </div>
        <div className="absolute bottom-52 right-12 text-sm text-gray-700 font-medium bg-white/90 px-3 py-1 rounded-lg">
          University District
        </div>

        {/* Roads */}
        <div className="absolute top-24 left-0 w-full h-1 bg-gray-400 opacity-50 transform rotate-12"></div>
        <div className="absolute top-40 left-0 w-full h-1 bg-gray-400 opacity-50 transform -rotate-6"></div>
        <div className="absolute bottom-60 left-0 w-full h-1 bg-gray-400 opacity-50 transform rotate-3"></div>
        <div className="absolute top-0 left-1/4 w-1 h-full bg-gray-400 opacity-50"></div>
        <div className="absolute top-0 right-1/3 w-1 h-full bg-gray-400 opacity-50"></div>

        {/* Delivery route */}
        <svg className="absolute inset-0 w-full h-full">
          <path 
            d="M 100 300 Q 200 250 280 280 Q 350 320 400 280" 
            stroke="#22c55e" 
            strokeWidth="4" 
            fill="none"
            strokeDasharray="8,8"
            className="animate-pulse"
          />
        </svg>

        {/* Destination marker */}
        <div className="absolute top-1/3 left-1/4 transform -translate-x-1/2 -translate-y-1/2">
          <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center border-4 border-white shadow-2xl">
            <span className="text-white text-lg">🏠</span>
          </div>
          <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-white px-2 py-1 rounded text-xs font-medium shadow-lg">
            Your Location
          </div>
        </div>

        {/* Delivery person marker */}
        <div className="absolute top-1/2 right-1/3 transform -translate-x-1/2 -translate-y-1/2">
          <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center border-4 border-white shadow-2xl animate-bounce">
            <span className="text-white text-lg">🚚</span>
          </div>
          <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-white px-2 py-1 rounded text-xs font-medium shadow-lg">
            Courtney
          </div>
        </div>

        {/* Fuel station marker */}
        <div className="absolute bottom-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center border-4 border-white shadow-2xl">
            <span className="text-white text-lg">⛽</span>
          </div>
          <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-white px-2 py-1 rounded text-xs font-medium shadow-lg">
            Petro Station
          </div>
        </div>

        {/* Current location indicator */}
        <div className="absolute bottom-20 right-6">
          <button className="w-12 h-12 bg-white rounded-full shadow-xl flex items-center justify-center border border-gray-200">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
          </button>
        </div>
      </div>

      {/* Floating Info Card */}
      <div className="absolute bottom-6 left-4 right-4 bg-white rounded-2xl shadow-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center mr-3">
              <span className="text-white text-sm">👨🏻</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Courtney Smith</h3>
              <div className="text-xs text-gray-600">Arriving in 8 minutes</div>
            </div>
          </div>
          <div className="flex space-x-2">
            <button 
              onClick={() => handleContact("message")}
              className="w-9 h-9 bg-green-500 rounded-full flex items-center justify-center"
            >
              <MessageCircleIcon className="w-4 h-4 text-white" />
            </button>
            <button 
              onClick={() => handleContact("call")}
              className="w-9 h-9 bg-green-500 rounded-full flex items-center justify-center"
            >
              <PhoneIcon className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-xl p-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Order #FF2024001</span>
            <span className="font-medium text-gray-900">$50.00</span>
          </div>
        </div>
      </div>

      {/* Bottom Navigation Indicator */}
      <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-black rounded-full"></div>
    </div>
  );
};