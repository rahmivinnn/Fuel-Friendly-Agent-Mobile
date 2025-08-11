import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "lucide-react";

export const PaymentPaypal = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const handleBack = () => {
    setLocation("/checkout");
  };

  const handlePayNow = () => {
    setLocation("/payment-done");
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
      <div className="flex items-center p-4 bg-white">
        <button onClick={handleBack} className="mr-4">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Checkout</h1>
      </div>

      {/* Progress Steps */}
      {renderProgressSteps()}

      {/* Payment Content */}
      <div className="px-4 pb-24">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Payment</h2>

        {/* PayPal Card */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl p-6 mb-6 text-white relative overflow-hidden">
          {/* PayPal Logo */}
          <div className="flex items-center justify-between mb-8">
            <div className="text-2xl font-bold">PayPal</div>
            <div className="text-sm opacity-80">****2927</div>
          </div>
          
          <div className="flex justify-between items-end">
            <div>
              <div className="text-xs opacity-80 mb-1">Account</div>
              <div className="text-sm font-medium">Personal Account</div>
            </div>
            <div className="bg-white/20 px-3 py-1 rounded text-xs">
              Connected
            </div>
          </div>
        </div>

        {/* PayPal Info */}
        <div className="bg-blue-50 rounded-2xl p-4 mb-6">
          <div className="flex items-center mb-3">
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mr-3">
              <span className="text-white font-bold">P</span>
            </div>
            <div>
              <div className="font-semibold text-gray-900">PayPal</div>
              <div className="text-sm text-gray-600">Complete payment securely</div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-4">
            <div className="text-sm text-gray-600 mb-2">You will be redirected to PayPal to complete this payment securely.</div>
            <div className="text-xs text-gray-500">Your payment information is protected by PayPal's security.</div>
          </div>
        </div>

        {/* Payment Amount */}
        <div className="bg-gray-50 rounded-2xl p-4 mb-6">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Total Amount</span>
            <span className="text-2xl font-bold text-green-600">$50.00</span>
          </div>
        </div>
      </div>

      {/* Bottom Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
        <Button
          onClick={handlePayNow}
          className="w-full bg-green-500 hover:bg-green-600 text-white py-4 rounded-2xl text-lg font-semibold"
        >
          Pay Now
        </Button>
        
        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mx-auto mt-4"></div>
      </div>
    </div>
  );
};