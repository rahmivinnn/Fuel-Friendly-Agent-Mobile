import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon, HeartIcon, PlusIcon, MinusIcon, TrashIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import { locationService, type LocationData } from "@/services/locationService";
import { stationService, type StationData, type AgentData } from "@/services/stationService";

interface GroceryItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export const StationDetails = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [currentLocationData, setCurrentLocationData] = useState<LocationData | null>(null);
  const [selectedStationData, setSelectedStationData] = useState<StationData | null>(null);
  const [groceries, setGroceries] = useState<GroceryItem[]>([]);
  const [selectedFuelType, setSelectedFuelType] = useState<string>("Regular");

  // Fetch station details and agents
  const { data: stationDetails, isLoading: isLoadingStation } = useQuery({
    queryKey: ['station-details', selectedStationData?.id],
    queryFn: async () => {
      if (!selectedStationData?.id) return null;
      return await stationService.getStationDetails(selectedStationData.id);
    },
    enabled: !!selectedStationData?.id,
  });

  useEffect(() => {
    // Get stored location and station data
    const locationDataStr = localStorage.getItem('currentLocationData');
    const stationDataStr = localStorage.getItem('selectedStationData');
    
    if (locationDataStr) {
      try {
        const locationData = JSON.parse(locationDataStr);
        setCurrentLocationData(locationData);
        
        // Set location-based groceries
        const locationSnacks = stationService.getLocationSnacks(locationData);
        setGroceries(locationSnacks.slice(0, 3).map(snack => ({
          ...snack,
          quantity: 0
        })));
      } catch (error) {
        console.error('Error parsing location data:', error);
      }
    }
    
    if (stationDataStr) {
      try {
        const stationData = JSON.parse(stationDataStr);
        setSelectedStationData(stationData);
        
        // Set default fuel type based on available types
        if (stationData.fuelTypes?.length > 0) {
          setSelectedFuelType(stationData.fuelTypes[0]);
        }
      } catch (error) {
        console.error('Error parsing station data:', error);
      }
    }
  }, []);

  const handleBack = () => {
    setLocation("/home");
  };

  const formatPrice = (price: number, currency: string, symbol: string): string => {
    if (currency === 'IDR') {
      return `${symbol}${(price * 15000).toLocaleString()}`;
    } else if (currency === 'JPY') {
      return `${symbol}${Math.round(price * 100)}`;
    } else if (currency === 'EUR') {
      return `${symbol}${(price * 0.85).toFixed(2)}`;
    } else if (currency === 'GBP') {
      return `${symbol}${(price * 0.75).toFixed(2)}`;
    } else if (currency === 'AUD' || currency === 'CAD') {
      return `${symbol}${(price * 1.35).toFixed(2)}`;
    } else if (currency === 'SGD') {
      return `${symbol}${(price * 1.25).toFixed(2)}`;
    }
    return `${symbol}${price.toFixed(2)}`;
  };

  const getFuelPrice = (fuelType: string): number => {
    if (!selectedStationData?.pricePerLiter) return 1.0;
    
    const priceMap = selectedStationData.pricePerLiter;
    const normalizedType = fuelType.toLowerCase();
    
    return priceMap[normalizedType] || 
           priceMap['regular'] || 
           priceMap['unleaded'] || 
           priceMap['pertalite'] || 
           Object.values(priceMap)[0] || 1.0;
  };

  const updateQuantity = (id: string, delta: number) => {
    setGroceries(prev => prev.map(item => 
      item.id === id 
        ? { ...item, quantity: Math.max(0, item.quantity + delta) }
        : item
    ));
  };

  const removeItem = (id: string) => {
    setGroceries(prev => prev.filter(item => item.id !== id));
  };

  const handleSelectFuelFriend = (agent: AgentData) => {
    // Store selected agent data for checkout
    localStorage.setItem('selectedAgentData', JSON.stringify(agent));
    localStorage.setItem('selectedFuelType', selectedFuelType);
    localStorage.setItem('selectedGroceries', JSON.stringify(groceries.filter(item => item.quantity > 0)));
    setLocation("/checkout");
  };

  const handleViewReviews = () => {
    setLocation("/reviews");
  };

  const handleDirectionsTo = (agent: AgentData) => {
    if (agent.currentLatitude && agent.currentLongitude) {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${agent.currentLatitude},${agent.currentLongitude}&travelmode=driving`;
      window.open(url, '_blank');
    }
  };

  if (isLoadingStation || !selectedStationData) {
    return (
      <div className="relative w-full min-h-screen bg-white">
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full"></div>
        </div>
      </div>
    );
  }

  const availableAgents = stationDetails?.availableAgents || [];
  const stationData = stationDetails || selectedStationData;

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white">
        <button onClick={handleBack} className="p-2">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Station Details</h1>
        <button className="p-2">
          <HeartIcon className="w-6 h-6 text-gray-400" />
        </button>
      </div>

      {/* Station Image */}
      <div className="relative mx-4 mb-6">
        <div className="w-full h-48 bg-gradient-to-br from-orange-300 via-pink-300 to-purple-400 rounded-2xl relative overflow-hidden">
          {stationData.imageUrl ? (
            <img 
              src={stationData.imageUrl} 
              alt={stationData.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              <div className="absolute inset-0 bg-gradient-to-t from-orange-400 to-purple-300"></div>
              <div className="absolute bottom-0 left-0 right-0 h-20 bg-gray-800 opacity-80"></div>
              <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-4">
                {[1,2,3,4,5].map(i => (
                  <div key={i} className="w-8 h-6 bg-white rounded-t-full opacity-90"></div>
                ))}
              </div>
            </>
          )}
        </div>
        
        {/* Logo overlay */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center border-4 border-white">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <span className="text-orange-500 font-bold text-xs">⛽</span>
            </div>
          </div>
        </div>
      </div>

      {/* Station Info */}
      <div className="px-4 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-1">{stationData.name}</h2>
        <div className="flex items-center text-gray-600 mb-2">
          <MapPinIcon className="w-4 h-4 mr-2 text-green-500" />
          <span className="text-sm">{stationData.address}</span>
        </div>
        
        <div className="flex items-center space-x-4 mb-4">
          <div className="flex items-center">
            <span className="text-yellow-500 mr-1">⭐</span>
            <span className="text-sm font-medium">{stationData.rating.toFixed(1)}</span>
            <button onClick={handleViewReviews} className="text-sm text-blue-600 ml-1">
              ({stationData.reviewCount} reviews)
            </button>
          </div>
          {stationData.distance && (
            <div className="text-sm text-gray-600">
              {stationData.distance.toFixed(1)}km away
            </div>
          )}
        </div>

        {/* Fuel Types & Prices */}
        <div className="bg-gray-50 rounded-2xl p-4 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Fuel Prices</h3>
          <div className="space-y-3">
            {(stationData.fuelTypes || []).map((fuelType, index) => (
              <div key={index} className="flex justify-between items-center py-2 border-b border-gray-200 last:border-b-0">
                <div className="flex items-center">
                  <input
                    type="radio"
                    id={fuelType}
                    name="fuelType"
                    value={fuelType}
                    checked={selectedFuelType === fuelType}
                    onChange={(e) => setSelectedFuelType(e.target.value)}
                    className="w-4 h-4 text-green-600 mr-3"
                  />
                  <label htmlFor={fuelType} className="text-gray-700 font-medium">
                    {fuelType}
                  </label>
                </div>
                <span className="font-semibold">
                  {currentLocationData ? 
                    formatPrice(getFuelPrice(fuelType), currentLocationData.currency, currentLocationData.currencySymbol) : 
                    `$${getFuelPrice(fuelType).toFixed(2)}`
                  } per liter
                </span>
              </div>
            ))}
            
            {/* Show fallback if no fuel types available */}
            {(!stationData.fuelTypes || stationData.fuelTypes.length === 0) && (
              <div className="text-center py-4">
                <p className="text-gray-500">Fuel type information not available</p>
                <p className="text-sm text-gray-400">Please try again later</p>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Station Info */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-green-500 rounded-full mr-3"></div>
            <span className="text-gray-700">Open 24/7</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-orange-500 rounded-full mr-3"></div>
            <span className="text-gray-700">Average Delivery time: 30 minutes</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-blue-500 rounded-full mr-3"></div>
            <span className="text-gray-700">{availableAgents.length} agents available</span>
          </div>
        </div>

        {/* Location-based Groceries */}
        {groceries.length > 0 && (
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Local Snacks</h3>
              <span className="text-sm text-gray-500">{currentLocationData?.country}</span>
            </div>
            <div className="space-y-3">
              {groceries.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-orange-400 rounded-lg mr-3 flex items-center justify-center">
                      <span className="text-xs">🥤</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-sm text-gray-600">
                        {currentLocationData ? 
                          formatPrice(item.price, currentLocationData.currency, currentLocationData.currencySymbol) : 
                          `$${item.price.toFixed(2)}`
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button 
                      onClick={() => updateQuantity(item.id, -1)}
                      className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center"
                    >
                      <MinusIcon className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.id, 1)}
                      className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center"
                    >
                      <PlusIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Available Fuel Friends (Agents) */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Available Fuel Friends</h3>
            <span className="text-sm text-green-600">{availableAgents.length} available</span>
          </div>
          
          {availableAgents.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {availableAgents.map((agent) => (
                <div key={agent.id} className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center text-lg">
                        {agent.avatar}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{agent.fullName}</p>
                        <div className="flex items-center space-x-3 text-sm text-gray-600">
                          <div className="flex items-center">
                            <span className="text-yellow-500 mr-1">⭐</span>
                            <span>{agent.rating.toFixed(1)} ({agent.reviewCount})</span>
                          </div>
                          {agent.distance && (
                            <div className="text-green-600">
                              {agent.distance.toFixed(1)}km away
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-xs text-green-600">Online</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button 
                      onClick={() => handleSelectFuelFriend(agent)}
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white text-sm py-2"
                    >
                      Select Agent
                    </Button>
                    <button 
                      onClick={() => handleDirectionsTo(agent)}
                      className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"
                      title="Get directions"
                    >
                      <MapPinIcon className="w-4 h-4" />
                    </button>
                    <a 
                      href={`tel:${agent.phone}`}
                      className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100"
                      title="Call agent"
                    >
                      <PhoneIcon className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 bg-gray-50 rounded-2xl">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl">👤</span>
              </div>
              <h4 className="font-medium text-gray-900 mb-2">No agents available</h4>
              <p className="text-sm text-gray-600">All fuel friends are currently busy. Please try again later.</p>
            </div>
          )}
        </div>

        {/* Order Button */}
        <Button 
          onClick={() => availableAgents.length > 0 && handleSelectFuelFriend(availableAgents[0])}
          disabled={availableAgents.length === 0}
          className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white py-4 rounded-2xl text-lg font-semibold mb-6"
        >
          {availableAgents.length > 0 ? 'Order Now' : 'No Agents Available'}
        </Button>

        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mx-auto mb-4"></div>
      </div>
    </div>
  );
};