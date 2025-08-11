import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "lucide-react";

export const OrderSummary = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const orderDetails = {
    fuelType: "Premium Gasoline",
    quantity: "10 liters",
    fuelPrice: "$36.67",
    deliveryFee: "$2.99",
    serviceFee: "$1.50",
    vehicleNumber: "Abcd123",
    deliveryTime: "Today, 9:30 AM",
    deliveryLocation: "129 Elm Street",
    guestNumber: "4 guests",
    totalAmount: "$50.00"
  };

  const handleBack = () => {
    setLocation("/checkout");
  };

  const handleConfirmPayment = () => {
    // TODO: Process payment
    setLocation("/payment-done");
  };

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center p-4 bg-white">
        <button onClick={handleBack} className="mr-4">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Order summary</h1>
      </div>

      {/* Order Confirmed Badge */}
      <div className="px-4 mb-6">
        <div className="flex items-center bg-green-50 px-4 py-3 rounded-2xl">
          <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3">
            <span className="text-white text-xs">✓</span>
          </div>
          <span className="text-green-700 font-medium">Order is being</span>
        </div>
      </div>

      {/* Order Details */}
      <div className="px-4 mb-6">
        <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Fuel order details</h2>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Fuel type</span>
            <span className="font-medium text-gray-900">{orderDetails.fuelType}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Quantity</span>
            <span className="font-medium text-gray-900">{orderDetails.quantity}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Fuel Price</span>
            <span className="font-medium text-gray-900">{orderDetails.fuelPrice}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Delivery Fee</span>
            <span className="font-medium text-gray-900">{orderDetails.deliveryFee}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Service fees</span>
            <span className="font-medium text-gray-900">{orderDetails.serviceFee}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Vehicle Number</span>
            <span className="font-medium text-gray-900">{orderDetails.vehicleNumber}</span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Guest Number</span>
            <span className="font-medium text-gray-900">{orderDetails.guestNumber}</span>
          </div>
        </div>
      </div>

      {/* Delivery Information */}
      <div className="px-4 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Delivery Information</h3>
        
        <div className="space-y-3">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-orange-500 rounded-full mr-3"></div>
            <div>
              <div className="text-sm text-gray-600">Delivery time</div>
              <div className="font-medium text-gray-900">{orderDetails.deliveryTime}</div>
            </div>
          </div>
          
          <div className="flex items-center">
            <div className="w-4 h-4 bg-red-500 rounded-full mr-3"></div>
            <div>
              <div className="text-sm text-gray-600">Delivery location</div>
              <div className="font-medium text-gray-900">{orderDetails.deliveryLocation}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Total Amount */}
      <div className="px-4 mb-6">
        <div className="bg-green-50 rounded-2xl p-4">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold text-gray-900">Total Amount</span>
            <span className="text-2xl font-bold text-green-600">{orderDetails.totalAmount}</span>
          </div>
        </div>
      </div>

      {/* Bottom Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
        <Button
          onClick={handleConfirmPayment}
          className="w-full bg-green-500 hover:bg-green-600 text-white py-4 rounded-2xl text-lg font-semibold"
        >
          Confirm Payment & Address
        </Button>
        
        <button className="w-full mt-3 text-green-600 font-medium">
          Edit Details
        </button>
        
        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mx-auto mt-4"></div>
      </div>
    </div>
  );
};