import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeftIcon, SendIcon, PhoneIcon } from "lucide-react";

interface Driver {
  name: string;
  avatar: string;
  phone: string;
  vehicle: string;
  rating: number;
}

const detectLocationFromCoords = (lat: number, lng: number): string => {
  if (lat >= -11 && lat <= 6 && lng >= 95 && lng <= 141) return 'Indonesia';
  if (lat >= 1.2 && lat <= 1.5 && lng >= 103.6 && lng <= 104.0) return 'Singapore';
  if (lat >= 24 && lat <= 46 && lng >= 123 && lng <= 146) return 'Japan';
  if (lat >= 49.9 && lat <= 60.9 && lng >= -8.2 && lng <= 1.8) return 'UK';
  if (lat >= 47.3 && lat <= 55.1 && lng >= 5.9 && lng <= 15.0) return 'Germany';
  if (lat >= -44.0 && lat <= -10.0 && lng >= 113.0 && lng <= 154.0) return 'Australia';
  return 'USA';
};

const getDriverData = (searchLocation: string): Driver => {
  const location = searchLocation?.toLowerCase() || 'indonesia';
  
  if (location.includes('indonesia') || location.includes('jakarta') || location.includes('bali')) {
    return {
      name: 'Ahmad Rahman',
      avatar: '👨🏽',
      phone: '+62 812-3456-7890',
      vehicle: 'Fuel Friend',
      rating: 4.9
    };
  } else if (location.includes('singapore')) {
    return {
      name: 'Wei Ming Tan',
      avatar: '👨🏻',
      phone: '+65 9123-4567',
      vehicle: 'Fuel Friend',
      rating: 4.8
    };
  } else if (location.includes('japan') || location.includes('tokyo')) {
    return {
      name: 'Hiroshi Tanaka',
      avatar: '👨🏻',
      phone: '+81 90-1234-5678',
      vehicle: 'Fuel Friend',
      rating: 4.9
    };
  } else if (location.includes('uk') || location.includes('london') || location.includes('england')) {
    return {
      name: 'James Wilson',
      avatar: '👨🏼',
      phone: '+44 7123-456789',
      vehicle: 'Fuel Friend',
      rating: 4.7
    };
  } else {
    return {
      name: 'Ahmad Rahman',
      avatar: '👨🏽',
      phone: '+62 812-3456-7890',
      vehicle: 'Fuel Friend',
      rating: 4.9
    };
  }
};

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string;
}

export const Message = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [newMessage, setNewMessage] = useState("");
  const [driver, setDriver] = useState<Driver | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Halo! Saya sedang dalam perjalanan mengantar BBM Anda. Akan sampai sekitar 10 menit lagi.",
      isUser: false,
      timestamp: "2:30 PM"
    },
    {
      id: "2", 
      text: "Great! Thank you for the update. I'll be waiting.",
      isUser: true,
      timestamp: "2:31 PM"
    },
    {
      id: "3",
      text: "Perfect! Is there a specific parking spot I should use?",
      isUser: false,
      timestamp: "2:32 PM"
    },
    {
      id: "4",
      text: "Yes, please park in the driveway. It's the house with the blue door.",
      isUser: true,
      timestamp: "2:33 PM"
    }
  ]);

  const handleBack = () => {
    setLocation("/track-order");
  };

  useEffect(() => {
    // Get driver data same as other pages
    let locationForDriver = 'Indonesia';
    
    const stationDataStr = localStorage.getItem('selectedStationData');
    if (stationDataStr) {
      try {
        const stationData = JSON.parse(stationDataStr);
        locationForDriver = stationData.searchLocation || stationData.address || locationForDriver;
      } catch (e) {}
    }
    
    const selectedLocation = localStorage.getItem('selectedLocation');
    if (selectedLocation && selectedLocation !== 'USA') {
      locationForDriver = selectedLocation;
    }
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const detectedCountry = detectLocationFromCoords(position.coords.latitude, position.coords.longitude);
          const driverData = getDriverData(detectedCountry);
          setDriver(driverData);
        },
        () => {
          const driverData = getDriverData(locationForDriver);
          setDriver(driverData);
        }
      );
    } else {
      const driverData = getDriverData(locationForDriver);
      setDriver(driverData);
    }
  }, []);

  const handleCall = () => {
    setLocation("/call");
  };

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      const message: Message = {
        id: Date.now().toString(),
        text: newMessage,
        isUser: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, message]);
      setNewMessage("");
      
      // Simulate delivery person response
      setTimeout(() => {
        const response: Message = {
          id: (Date.now() + 1).toString(),
          text: "Got it! I'll be there shortly. Thank you!",
          isUser: false,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, response]);
      }, 1000);
    }
  };

  return (
    <div className="relative w-full min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white border-b border-gray-200">
        <div className="flex items-center">
          <button onClick={handleBack} className="mr-4">
            <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
          </button>
          <div className="flex items-center">
            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center mr-3">
              <span className="text-white text-lg">{driver?.avatar || '👨🏽'}</span>
            </div>
            <div>
              <h2 className="font-semibold text-gray-900">{driver?.name || 'Loading...'}</h2>
              <p className="text-sm text-green-600">Online • {driver?.vehicle || ''}</p>
            </div>
          </div>
        </div>
        <button onClick={handleCall} className="p-2">
          <PhoneIcon className="w-6 h-6 text-gray-600" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
              message.isUser 
                ? 'bg-green-500 text-white' 
                : 'bg-gray-100 text-gray-900'
            }`}>
              <p className="text-sm">{message.text}</p>
              <p className={`text-xs mt-1 ${
                message.isUser ? 'text-green-100' : 'text-gray-500'
              }`}>
                {message.timestamp}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Message Input */}
      <div className="p-4 bg-white border-t border-gray-200">
        <div className="flex items-center space-x-3">
          <Input
            type="text"
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            className="flex-1 px-4 py-3 rounded-2xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className="w-12 h-12 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center"
          >
            <SendIcon className="w-5 h-5 text-white" />
          </Button>
        </div>
      </div>

      {/* Bottom Navigation Indicator */}
      <div className="w-32 h-1 bg-black rounded-full mx-auto mb-2"></div>
    </div>
  );
};