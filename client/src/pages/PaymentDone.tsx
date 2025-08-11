import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";

export const PaymentDone = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    // Create order when payment is done
    const createOrderFromPayment = () => {
      try {
        const checkoutData = JSON.parse(localStorage.getItem('checkoutData') || '{}');
        const stationData = JSON.parse(localStorage.getItem('selectedStationData') || '{}');
        
        if (checkoutData && stationData) {
          const newOrderId = `FF${Date.now()}`;
          const newOrder = {
            id: newOrderId,
            stationName: stationData.name || 'Unknown Station',
            fuelType: checkoutData.fuelType || 'Regular',
            quantity: parseInt(checkoutData.quantity?.replace(' liters', '') || '10'),
            totalPrice: parseFloat((Math.random() * 50 + 30).toFixed(2)),
            currency: stationData.currency || 'USD',
            status: 'confirmed' as const,
            createdAt: new Date(),
            deliveryAddress: checkoutData.address || 'Unknown Address'
          };
          
          // Save to localStorage
          const existingOrders = JSON.parse(localStorage.getItem('fuelFriendOrders') || '[]');
          const updatedOrders = [...existingOrders, newOrder];
          localStorage.setItem('fuelFriendOrders', JSON.stringify(updatedOrders));
          
          setOrderId(newOrderId);
          console.log('✅ Order created:', newOrder);
        }
      } catch (error) {
        console.error('Error creating order:', error);
      }
    };
    
    createOrderFromPayment();
    
    // Auto redirect after 3 seconds
    const timer = setTimeout(() => {
      if (orderId) {
        setLocation(`/track-order/${orderId}`);
      } else {
        setLocation("/my-orders");
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [setLocation, orderId]);

  const handleTrackOrder = () => {
    if (orderId) {
      setLocation(`/track-order/${orderId}`);
    } else {
      setLocation("/my-orders");
    }
  };

  const handleBackToHome = () => {
    setLocation("/home");
  };

  const renderProgressSteps = () => (
    <div className="flex items-center justify-center mb-6">
      <div className="flex items-center">
        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
          ✓
        </div>
        <div className="w-8 h-0.5 bg-green-500 mx-1"></div>
      </div>
      <div className="flex items-center">
        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
          ✓
        </div>
        <div className="w-8 h-0.5 bg-green-500 mx-1"></div>
      </div>
      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
        ✓
      </div>
    </div>
  );

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center justify-center p-4 bg-white">
        <h1 className="text-lg font-semibold text-gray-900">Checkout</h1>
      </div>

      {/* Progress Steps */}
      {renderProgressSteps()}

      {/* Success Content */}
      <div className="px-4 flex flex-col items-center justify-center min-h-[60vh]">
        {/* Success Icon */}
        <div className="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center mb-8">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        </div>

        {/* Success Message */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-3">Your payment has been made successfully</h2>
          <p className="text-gray-600 text-base leading-relaxed max-w-sm">
            Thank you for your order! You will receive a confirmation email shortly.
          </p>
        </div>

        {/* Order Details */}
        <div className="bg-gray-50 rounded-2xl p-4 w-full max-w-sm mb-8">
          <div className="text-center">
            <div className="text-sm text-gray-600 mb-1">Order ID</div>
            <div className="font-semibold text-gray-900">#{orderId || 'Loading...'}</div>
          </div>
        </div>

        {/* Buttons */}
        <div className="w-full max-w-sm space-y-3">
          <Button
            onClick={handleTrackOrder}
            className="w-full bg-green-500 hover:bg-green-600 text-white py-4 rounded-2xl text-lg font-semibold"
          >
            Track Order
          </Button>
          
          <Button
            onClick={handleBackToHome}
            variant="outline"
            className="w-full border-green-500 text-green-600 hover:bg-green-50 py-4 rounded-2xl text-lg font-semibold"
          >
            Back to Home
          </Button>
        </div>
      </div>

      {/* Bottom Navigation Indicator */}
      <div className="w-32 h-1 bg-black rounded-full mx-auto mb-4"></div>
    </div>
  );
};