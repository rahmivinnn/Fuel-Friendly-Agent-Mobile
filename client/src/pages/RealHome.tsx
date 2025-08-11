import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BellIcon, MicIcon, SlidersHorizontalIcon, MapPinIcon, LocateIcon } from "lucide-react";
import { ordersAPI } from "@/lib/api";
import { locationService, type LocationData } from "@/services/locationService";
import { stationService, type StationData } from "@/services/stationService";
import logoImage from "@assets/Layer_1_1754633941631.png";
import homeIcon from "@assets/Frame 43 (1)_1754636494307.png";
import myOrdersIcon from "@assets/Frame 44 (1)_1754636494307.png";
import trackOrderIcon from "@assets/Frame 45 (1)_1754636494306.png";
import settingsIcon from "@assets/Frame 46 (1)_1754636494294.png";

interface LocationSuggestion {
  name: string;
  country: string;
  currency: string;
}

const locationSuggestions: LocationSuggestion[] = [
  { name: "Indonesia", country: "Indonesia", currency: "IDR" },
  { name: "Singapore", country: "Singapore", currency: "SGD" },
  { name: "Japan", country: "Japan", currency: "JPY" },
  { name: "United Kingdom", country: "United Kingdom", currency: "GBP" },
  { name: "United States", country: "United States", currency: "USD" },
];

export const RealHome = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("Home");
  const [searchQuery, setSearchQuery] = useState("");
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [currentLocationData, setCurrentLocationData] = useState<LocationData | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  // Fetch fuel stations from backend based on current location
  const { data: stations = [], isLoading: isLoadingStations, refetch: refetchStations } = useQuery({
    queryKey: ['fuel-stations', currentLocationData?.country, currentLocationData?.latitude, currentLocationData?.longitude, searchQuery],
    queryFn: async () => {
      try {
        if (!currentLocationData) return [];
        return await stationService.getNearbyStations(currentLocationData, searchQuery || undefined);
      } catch (error) {
        console.error('Error fetching stations:', error);
        return [];
      }
    },
    enabled: !!currentLocationData,
  });

  // Fetch user orders from backend
  const { data: orders = [] } = useQuery({
    queryKey: ['user-orders'],
    queryFn: async () => {
      try {
        const response = await ordersAPI.getUserOrders();
        if (response && typeof response === 'object' && 'data' in response) {
          const responseData = response as unknown as { success: boolean; data: { orders: any[] } };
          return responseData.success ? responseData.data.orders : [];
        }
        return [];
      } catch (error) {
        console.error('Error fetching orders:', error);
        return [];
      }
    },
  });

  // Initialize location detection
  useEffect(() => {
    initializeLocation();
    
    // Subscribe to location updates
    const unsubscribe = locationService.onLocationUpdate((location) => {
      setCurrentLocationData(location);
      refetchStations();
    });
    
    return unsubscribe;
  }, [refetchStations]);
  
  const initializeLocation = async () => {
    setIsDetectingLocation(true);
    try {
      const location = await locationService.getCurrentLocation();
      setCurrentLocationData(location);
    } catch (error) {
      console.error('Location detection failed:', error);
    } finally {
      setIsDetectingLocation(false);
    }
  };

  const formatPrice = (price: any, currency: string, symbol: string): string => {
    if (!price || typeof price !== 'object') return 'N/A';
    
    // Get the first available price
    const priceValue = price.regular || price.unleaded || price.pertalite || price.premium || Object.values(price)[0];
    
    if (!priceValue) return 'N/A';
    
    if (currency === 'IDR') {
      return `${symbol}${(priceValue * 15000).toLocaleString()}`;
    } else if (currency === 'JPY') {
      return `${symbol}${Math.round(priceValue * 100)}`;
    }
    return `${symbol}${priceValue.toFixed(2)}`;
  };

  const handleStationSelect = (station: StationData) => {
    // Store selected station data for details page
    const stationData = {
      id: station.id,
      name: station.name,
      address: station.address,
      city: station.city,
      country: station.country,
      latitude: station.latitude,
      longitude: station.longitude,
      rating: station.rating,
      reviews: station.reviewCount,
      currency: station.currency,
      pricePerLiter: station.pricePerLiter,
      fuelTypes: station.fuelTypes,
      imageUrl: station.imageUrl,
      distance: station.distance
    };
    
    localStorage.setItem('selectedStationData', JSON.stringify(stationData));
    localStorage.setItem('currentLocationData', JSON.stringify(currentLocationData));
    setLocation("/station-details");
  };

  const handleLocationSelect = async (location: LocationSuggestion) => {
    setShowLocationDropdown(false);
    setIsDetectingLocation(true);
    try {
      const newLocation = await locationService.setLocationByCountry(location.country);
      setCurrentLocationData(newLocation);
    } catch (error) {
      console.error('Failed to set location:', error);
    } finally {
      setIsDetectingLocation(false);
    }
  };

  const handleManualLocationDetection = async () => {
    setIsDetectingLocation(true);
    try {
      const location = await locationService.getCurrentLocation();
      setCurrentLocationData(location);
    } catch (error) {
      console.error('Manual location detection failed:', error);
    } finally {
      setIsDetectingLocation(false);
    }
  };

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    switch (tab) {
      case "Home":
        setLocation("/home");
        break;
      case "My Orders":
        setLocation("/my-orders");
        break;
      case "Track Order":
        setLocation("/my-orders");
        break;
      case "Settings":
        setLocation("/settings");
        break;
    }
  };

  return (
    <div className="relative w-full min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white px-4 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img src={logoImage} alt="FuelFriend" className="w-8 h-8" />
            <h1 className="text-xl font-bold text-gray-900">FuelFriend</h1>
          </div>
          <div className="flex items-center space-x-2">
            <button className="p-2 hover:bg-gray-100 rounded-full">
              <BellIcon className="w-6 h-6 text-gray-600" />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-full">
              <SlidersHorizontalIcon className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Enhanced Location Selector */}
      <div className="bg-white px-4 py-3 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="relative flex-1">
            <button
              onClick={() => setShowLocationDropdown(!showLocationDropdown)}
              className="flex items-center space-x-2 text-gray-700 hover:text-gray-900"
              disabled={isDetectingLocation}
            >
              <MapPinIcon className={`w-5 h-5 ${isDetectingLocation ? 'text-orange-500 animate-pulse' : 'text-green-500'}`} />
              <div className="text-left">
                <div className="font-medium">
                  {isDetectingLocation ? 'Detecting Location...' : currentLocationData?.city || 'Loading...'}
                </div>
                <div className="text-xs text-gray-500">
                  {currentLocationData?.country} ({currentLocationData?.currency || 'USD'})
                </div>
              </div>
            </button>

            {showLocationDropdown && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                {locationSuggestions.map((location, index) => (
                  <button
                    key={index}
                    onClick={() => handleLocationSelect(location)}
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center justify-between"
                  >
                    <span className="font-medium">{location.name}</span>
                    <span className="text-sm text-gray-500">{location.currency}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          
          <button
            onClick={handleManualLocationDetection}
            className="p-2 ml-2 hover:bg-gray-100 rounded-full"
            disabled={isDetectingLocation}
            title="Detect current location"
          >
            <LocateIcon className={`w-5 h-5 ${isDetectingLocation ? 'text-orange-500 animate-pulse' : 'text-gray-600'}`} />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white px-4 py-3 border-b border-gray-100">
        <div className="relative">
          <Input
            type="text"
            placeholder="Search fuel stations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:border-green-500"
          />
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
            <MapPinIcon className="w-5 h-5 text-gray-400" />
          </div>
          <button className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <MicIcon className="w-5 h-5 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 py-6 pb-20">
        {/* Enhanced Location Info & Quick Stats */}
        {currentLocationData && (
          <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-2xl p-4 mb-6 border border-gray-100">
            <div className="flex items-center space-x-3 mb-3">
              <MapPinIcon className="w-5 h-5 text-green-600" />
              <div>
                <div className="font-semibold text-gray-900">{currentLocationData.city}, {currentLocationData.country}</div>
                <div className="text-sm text-gray-600">{currentLocationData.address}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-xl font-bold text-green-600">{stations.length}</div>
                <div className="text-xs text-gray-600">Stations Available</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-blue-600">{orders.length}</div>
                <div className="text-xs text-gray-600">Recent Orders</div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Orders */}
        {orders.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Recent Orders</h2>
            <div className="space-y-3">
              {orders.slice(0, 2).map((order: any) => (
                <div key={order.id} className="bg-white rounded-2xl p-4 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{order.stationName || 'Station'}</div>
                      <div className="text-sm text-gray-600">{order.fuelType} • {order.quantity}L</div>
                      <div className="text-sm text-green-600 font-medium capitalize">{order.status}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-gray-900">
                        {currentLocationData ? 
                          formatPrice({regular: order.totalAmount}, order.currency || currentLocationData.currency, currentLocationData.currencySymbol) : 
                          `$${order.totalAmount}`
                        }
                      </div>
                      <button
                        onClick={() => setLocation(`/track-order/${order.id}`)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        Track →
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Nearby Fuel Stations */}
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Nearby Fuel Stations</h2>
          
          {isLoadingStations ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-4 border border-gray-200 animate-pulse">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gray-200 rounded-xl"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2 mb-1"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : stations.length > 0 ? (
            <div className="space-y-3">
              {stations.map((station) => (
                <button
                  key={station.id}
                  onClick={() => handleStationSelect(station)}
                  className="w-full bg-white rounded-2xl p-4 border border-gray-200 hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-blue-100 rounded-xl flex items-center justify-center">
                      <span className="text-2xl">⛽</span>
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{station.name}</div>
                      <div className="text-sm text-gray-600">{station.address}</div>
                      <div className="flex items-center space-x-4 mt-2">
                        <div className="flex items-center space-x-1">
                          <span className="text-yellow-500">⭐</span>
                          <span className="text-sm font-medium">{station.rating.toFixed(1)}</span>
                          <span className="text-sm text-gray-500">({station.reviewCount})</span>
                        </div>
                        <div className="text-sm font-medium text-green-600">
                          {currentLocationData ? 
                            formatPrice(station.pricePerLiter, currentLocationData.currency, currentLocationData.currencySymbol) :
                            formatPrice(station.pricePerLiter, station.currency, '$')
                          }/L
                        </div>
                        {station.distance && (
                          <div className="text-xs text-gray-500">
                            {station.distance.toFixed(1)}km away
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPinIcon className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No stations found</h3>
              <p className="text-gray-600 mb-4">
                {isDetectingLocation 
                  ? "Detecting your location..." 
                  : "Try selecting a different location or check your connection."
                }
              </p>
              {!currentLocationData && (
                <Button 
                  onClick={handleManualLocationDetection}
                  className="bg-green-500 hover:bg-green-600 text-white"
                  disabled={isDetectingLocation}
                >
                  {isDetectingLocation ? "Detecting..." : "Detect Location"}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2">
        <div className="flex justify-around items-center">
          <button 
            onClick={() => handleTabClick("Home")}
            className={`flex flex-col items-center py-2 px-3 ${activeTab === "Home" ? "opacity-100" : "opacity-60"}`}
          >
            <img src={homeIcon} alt="Home" className="w-12 h-12 object-contain" />
          </button>
          <button 
            onClick={() => handleTabClick("My Orders")}
            className={`flex flex-col items-center py-2 px-3 ${activeTab === "My Orders" ? "opacity-100" : "opacity-60"}`}
          >
            <img src={myOrdersIcon} alt="My Orders" className="w-12 h-12 object-contain" />
          </button>
          <button 
            onClick={() => handleTabClick("Track Order")}
            className={`flex flex-col items-center py-2 px-3 ${activeTab === "Track Order" ? "opacity-100" : "opacity-60"}`}
          >
            <img src={trackOrderIcon} alt="Track Order" className="w-14 h-14 object-contain" />
          </button>
          <button 
            onClick={() => handleTabClick("Settings")}
            className={`flex flex-col items-center py-2 px-3 ${activeTab === "Settings" ? "opacity-100" : "opacity-60"}`}
          >
            <img src={settingsIcon} alt="Settings" className="w-12 h-12 object-contain" />
          </button>
        </div>
      </div>
    </div>
  );
};