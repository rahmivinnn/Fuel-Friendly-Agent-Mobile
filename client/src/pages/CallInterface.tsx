import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { PhoneIcon, PhoneOffIcon, MicIcon, MicOffIcon, SpeakerIcon, MessageCircleIcon } from "lucide-react";

interface Driver {
  name: string;
  avatar: string;
  phone: string;
  vehicle: string;
  rating: number;
}

// Same location detection as TrackOrder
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

export const CallInterface = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [driver, setDriver] = useState<Driver | null>(null);

  useEffect(() => {
    // Get driver data based on location
    let locationForDriver = 'Indonesia';
    
    // Try to get from various sources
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
    
    // Get location from coordinates if available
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
    
    const timer = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    setLocation("/track-order");
  };

  const handleMessage = () => {
    setLocation("/message");
  };

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-b from-green-400 to-green-600 flex flex-col items-center justify-between py-12 text-white">
      {/* Contact Info */}
      <div className="flex flex-col items-center mt-16">
        <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center mb-6 shadow-2xl">
          <span className="text-6xl">{driver?.avatar || '👨🏽'}</span>
        </div>
        <h2 className="text-2xl font-bold mb-2">{driver?.name || 'Loading...'}</h2>
        <p className="text-sm opacity-75 mb-2">{driver?.phone || ''}</p>
        <p className="text-xs opacity-60 mb-1">{driver?.vehicle || ''}</p>
        <p className="text-lg opacity-90 mb-4">Calling...</p>
        <p className="text-base opacity-80">{formatDuration(callDuration)}</p>
      </div>

      {/* Call Controls */}
      <div className="flex flex-col items-center space-y-8">
        {/* Top row controls */}
        <div className="flex space-x-8">
          <button 
            onClick={() => setIsMuted(!isMuted)}
            className={`w-16 h-16 rounded-full flex items-center justify-center ${isMuted ? 'bg-red-500' : 'bg-white/20'} backdrop-blur-sm`}
          >
            {isMuted ? <MicOffIcon className="w-8 h-8" /> : <MicIcon className="w-8 h-8" />}
          </button>
          
          <button 
            onClick={() => setIsSpeaker(!isSpeaker)}
            className={`w-16 h-16 rounded-full flex items-center justify-center ${isSpeaker ? 'bg-blue-500' : 'bg-white/20'} backdrop-blur-sm`}
          >
            <SpeakerIcon className="w-8 h-8" />
          </button>
          
          <button 
            onClick={handleMessage}
            className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm"
          >
            <MessageCircleIcon className="w-8 h-8" />
          </button>
        </div>

        {/* End call button */}
        <button 
          onClick={handleEndCall}
          className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center shadow-2xl"
        >
          <PhoneOffIcon className="w-10 h-10" />
        </button>
      </div>

      {/* Bottom space */}
      <div></div>
    </div>
  );
};