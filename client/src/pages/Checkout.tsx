import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeftIcon, MapPinIcon, UserIcon, CreditCardIcon } from "lucide-react";
import { locationService, type LocationData } from "@/services/locationService";
import { stationService, type StationData, type AgentData } from "@/services/stationService";
import { receiptService, type TransactionData } from "@/services/receiptService";

export const Checkout = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState<number>(15);
  const [selectedTime, setSelectedTime] = useState<string>("11:00 AM");
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Location-aware data
  const [currentLocationData, setCurrentLocationData] = useState<LocationData | null>(null);
  const [selectedStationData, setSelectedStationData] = useState<StationData | null>(null);
  const [selectedAgentData, setSelectedAgentData] = useState<AgentData | null>(null);
  const [selectedFuelType, setSelectedFuelType] = useState<string>("");
  const [selectedGroceries, setSelectedGroceries] = useState<any[]>([]);
  const [availableFuelTypes, setAvailableFuelTypes] = useState<string[]>([]);
  const [locationSnacks, setLocationSnacks] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    address: "",
    phoneNumber: "",
    vehicleBrand: "",
    vehicleColor: "",
    fuelQuantity: 10,
    deliveryTime: "11:00 AM",
    paymentMethod: "credit_card"
  });

  // Initialize checkout data
  useEffect(() => {
    // Get stored data from previous screens
    const locationDataStr = localStorage.getItem('currentLocationData');
    const stationDataStr = localStorage.getItem('selectedStationData');
    const agentDataStr = localStorage.getItem('selectedAgentData');
    const fuelType = localStorage.getItem('selectedFuelType');
    const groceriesStr = localStorage.getItem('selectedGroceries');
    
    if (locationDataStr) {
      const locationData = JSON.parse(locationDataStr);
      setCurrentLocationData(locationData);
      setFormData(prev => ({ ...prev, address: locationData.address }));
      
      // Set location-based fuel types and snacks
      const fuelTypes = stationService.getLocationFuelTypes(locationData);
      setAvailableFuelTypes(fuelTypes);
      
      const snacks = stationService.getLocationSnacks(locationData);
      setLocationSnacks(snacks);
    }
    
    if (stationDataStr) {
      setSelectedStationData(JSON.parse(stationDataStr));
    }
    
    if (agentDataStr) {
      setSelectedAgentData(JSON.parse(agentDataStr));
    }
    
    if (fuelType) {
      setSelectedFuelType(fuelType);
    }
    
    if (groceriesStr) {
      setSelectedGroceries(JSON.parse(groceriesStr));
    }
  }, []);
  
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      setLocation("/station-details");
    }
  };

  const handleNext = async () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      // Process transaction
      if (!currentLocationData || !selectedStationData || !selectedAgentData) {
        alert('Missing required data. Please start over.');
        return;
      }
      
      setIsProcessing(true);
      try {
        const transactionData: TransactionData = {
          stationData: selectedStationData,
          agentData: selectedAgentData,
          locationData: currentLocationData,
          fuelType: selectedFuelType || availableFuelTypes[0],
          fuelQuantity: formData.fuelQuantity,
          groceries: selectedGroceries,
          deliveryAddress: formData.address,
          paymentMethod: formData.paymentMethod,
          scheduledDeliveryTime: selectedTime
        };
        
        const receipt = await receiptService.processTransaction(transactionData);
        
        // Store receipt ID and navigate to success page
        localStorage.setItem('latestReceiptId', receipt.id);
        setLocation('/payment-done');
      } catch (error) {
        console.error('Transaction failed:', error);
        alert('Transaction failed: ' + (error as Error).message);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const renderProgressSteps = () => (
    <div className="flex items-center justify-center mb-6">
      <div className="flex items-center">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${currentStep >= 1 ? 'bg-green-500' : 'bg-gray-300'}`}>
          {currentStep > 1 ? '✓' : '1'}
        </div>
        <div className="w-8 h-0.5 bg-gray-300 mx-1"></div>
      </div>
      <div className="flex items-center">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${currentStep >= 2 ? 'bg-green-500' : 'bg-gray-300'}`}>
          {currentStep > 2 ? '✓' : '2'}
        </div>
        <div className="w-8 h-0.5 bg-gray-300 mx-1"></div>
      </div>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${currentStep >= 3 ? 'bg-green-500' : 'bg-gray-300'}`}>
        3
      </div>
    </div>
  );

  const calculateSubtotal = () => {
    if (!selectedStationData || !currentLocationData) return 0;
    
    // Fuel cost
    const fuelPrice = getFuelPrice() * formData.fuelQuantity;
    
    // Snacks cost
    const snacksPrice = selectedGroceries.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    return fuelPrice + snacksPrice;
  };
  
  const calculateTax = () => {
    if (!currentLocationData) return 0;
    const subtotal = calculateSubtotal();
    return stationService.calculateLocalTax(subtotal, currentLocationData);
  };
  
  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };
  
  const getFuelPrice = () => {
    if (!selectedStationData?.pricePerLiter) return 1.0;
    const normalizedType = (selectedFuelType || availableFuelTypes[0] || '').toLowerCase();
    return selectedStationData.pricePerLiter[normalizedType] || 
           selectedStationData.pricePerLiter['regular'] || 
           Object.values(selectedStationData.pricePerLiter)[0] || 1.0;
  };
  
  const formatPrice = (amount: number) => {
    if (!currentLocationData) return `$${amount.toFixed(2)}`;
    return `${currentLocationData.currencySymbol}${amount.toFixed(2)}`;
  };
  
  const renderStep1 = () => (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Delivery Details</h2>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Current location</label>
        <Input
          type="text"
          value={formData.address}
          onChange={(e) => handleInputChange("address", e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
        <Input
          type="tel"
          value={formData.phoneNumber}
          onChange={(e) => handleInputChange("phoneNumber", e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Brand</label>
          <Input
            type="text"
            value={formData.vehicleBrand}
            onChange={(e) => handleInputChange("vehicleBrand", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Color</label>
          <Input
            type="text"
            value={formData.vehicleColor}
            onChange={(e) => handleInputChange("vehicleColor", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Fuel Type</label>
          <Select value={selectedFuelType} onValueChange={setSelectedFuelType}>
            <SelectTrigger className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500">
              <SelectValue placeholder="Select fuel type" />
            </SelectTrigger>
            <SelectContent>
              {availableFuelTypes.map((type) => (
                <SelectItem key={type} value={type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Quantity (Liters)</label>
          <Select 
            value={formData.fuelQuantity.toString()} 
            onValueChange={(value) => setFormData(prev => ({ ...prev, fuelQuantity: parseInt(value) }))}
          >
            <SelectTrigger className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 liters</SelectItem>
              <SelectItem value="10">10 liters</SelectItem>
              <SelectItem value="15">15 liters</SelectItem>
              <SelectItem value="20">20 liters</SelectItem>
              <SelectItem value="25">25 liters</SelectItem>
              <SelectItem value="30">30 liters</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Order Summary */}
      <div className="bg-gray-50 rounded-2xl p-4 mt-6">
        <h3 className="font-semibold text-gray-900 mb-3">Order Summary</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Station:</span>
            <span className="font-medium">{selectedStationData?.name}</span>
          </div>
          <div className="flex justify-between">
            <span>Agent:</span>
            <span className="font-medium">{selectedAgentData?.fullName}</span>
          </div>
          <div className="flex justify-between">
            <span>Fuel:</span>
            <span>{selectedFuelType || availableFuelTypes[0]} ({formData.fuelQuantity}L)</span>
          </div>
          {selectedGroceries.length > 0 && (
            <div className="flex justify-between">
              <span>Snacks:</span>
              <span>{selectedGroceries.length} items</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900 mb-6">February</h2>
      
      {/* Calendar */}
      <div className="bg-gray-50 rounded-2xl p-4">
        <div className="grid grid-cols-7 gap-2 mb-4">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
            <div key={`${day}-${index}`} className="text-center text-sm font-medium text-gray-500 py-2">
              {day}
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 28 }, (_, i) => (
            <button
              key={i}
              onClick={() => setSelectedDate(i + 1)}
              className={`aspect-square flex items-center justify-center text-sm rounded-lg transition-colors ${
                i + 1 === selectedDate 
                  ? 'bg-green-500 text-white' 
                  : 'text-gray-700 hover:bg-gray-200 active:bg-gray-300'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Time Selection */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-gray-900">Select delivery time</h3>
        <div className="grid grid-cols-2 gap-3">
          <button 
            onClick={() => setSelectedTime("10:45 AM")}
            className={`p-3 rounded-xl text-center transition-colors ${
              selectedTime === "10:45 AM" 
                ? 'bg-green-500 text-white' 
                : 'border border-gray-300 hover:border-green-500'
            }`}
          >
            <div className="text-sm font-medium">10:45 AM</div>
          </button>
          <button 
            onClick={() => setSelectedTime("11:00 AM")}
            className={`p-3 rounded-xl text-center transition-colors ${
              selectedTime === "11:00 AM" 
                ? 'bg-green-500 text-white' 
                : 'border border-gray-300 hover:border-green-500'
            }`}
          >
            <div className="text-sm font-medium">11:00 AM</div>
          </button>
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Payment & Summary</h2>
      
      {/* Payment Method Selection */}
      <div className="space-y-4 mb-6">
        <h3 className="font-semibold text-gray-900">Payment Method</h3>
        <div 
          className={`flex items-center justify-between p-4 border rounded-xl cursor-pointer ${
            formData.paymentMethod === 'credit_card' ? 'border-green-500 bg-green-50' : 'border-gray-300'
          }`}
          onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'credit_card' }))}
        >
          <div className="flex items-center">
            <CreditCardIcon className="w-5 h-5 mr-3 text-blue-500" />
            <span className="font-medium">Credit Card</span>
          </div>
          <div className={`w-5 h-5 border-2 rounded-full ${
            formData.paymentMethod === 'credit_card' ? 'border-green-500 bg-green-500' : 'border-gray-300'
          }`}></div>
        </div>

        <div 
          className={`flex items-center justify-between p-4 border rounded-xl cursor-pointer ${
            formData.paymentMethod === 'cash' ? 'border-green-500 bg-green-50' : 'border-gray-300'
          }`}
          onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'cash' }))}
        >
          <div className="flex items-center">
            <div className="w-5 h-5 bg-green-500 rounded mr-3 flex items-center justify-center">
              <span className="text-white text-xs">💰</span>
            </div>
            <span className="font-medium">Cash on Delivery</span>
          </div>
          <div className={`w-5 h-5 border-2 rounded-full ${
            formData.paymentMethod === 'cash' ? 'border-green-500 bg-green-500' : 'border-gray-300'
          }`}></div>
        </div>
      </div>
      
      {/* Order Total */}
      <div className="bg-gray-50 rounded-2xl p-4">
        <h3 className="font-semibold text-gray-900 mb-4">Order Total</h3>
        <div className="space-y-2">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span>{formatPrice(calculateSubtotal())}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax ({currentLocationData?.country}):</span>
            <span>{formatPrice(calculateTax())}</span>
          </div>
          <div className="border-t border-gray-300 pt-2 flex justify-between font-bold text-lg">
            <span>Total:</span>
            <span className="text-green-600">{formatPrice(calculateTotal())}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center p-4 bg-white">
        <button onClick={handleBack} className="mr-4">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Checkout</h1>
      </div>

      {/* Progress Steps */}
      {renderProgressSteps()}

      {/* Content */}
      <div className="px-4 pb-24">
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
      </div>

      {/* Bottom Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
        <Button
          onClick={handleNext}
          disabled={isProcessing}
          className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white py-4 rounded-2xl text-lg font-semibold"
        >
          {isProcessing ? (
            <div className="flex items-center space-x-2">
              <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
              <span>Processing...</span>
            </div>
          ) : (
            currentStep === 3 ? `Pay ${formatPrice(calculateTotal())}` : 'Save & Continue'
          )}
        </Button>
        
        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mx-auto mt-4"></div>
      </div>
    </div>
  );
};