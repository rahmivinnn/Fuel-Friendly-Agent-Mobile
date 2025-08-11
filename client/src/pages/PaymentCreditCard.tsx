import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeftIcon } from "lucide-react";

export const PaymentCreditCard = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    bankName: "BANK NAME",
    cardNumber: "",
    cardHolderName: "",
    expiryDate: "",
    cvvCode: ""
  });
  const [saveCard, setSaveCard] = useState(false);

  const handleBack = () => {
    setLocation("/checkout");
  };

  const handlePayNow = () => {
    setLocation("/payment-done");
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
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

        {/* Credit Card */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl p-6 mb-6 text-white relative overflow-hidden">
          {/* Mastercard pattern */}
          <div className="absolute top-4 right-4">
            <div className="flex">
              <div className="w-8 h-8 bg-red-500 rounded-full opacity-80"></div>
              <div className="w-8 h-8 bg-orange-400 rounded-full -ml-4 opacity-80"></div>
            </div>
          </div>
          
          <div className="mb-4">
            <div className="text-sm opacity-80">{formData.bankName}</div>
          </div>
          
          <div className="mb-6">
            <div className="text-2xl font-mono tracking-wider">
              {formData.cardNumber || "1234 5678 9012 3456"}
            </div>
          </div>
          
          <div className="flex justify-between items-end">
            <div>
              <div className="text-xs opacity-80 mb-1">Card Holder</div>
              <div className="text-sm font-medium">
                {formData.cardHolderName || "Card Holder Name"}
              </div>
            </div>
            <div>
              <div className="text-xs opacity-80 mb-1">Expiry Date</div>
              <div className="text-sm font-medium">
                {formData.expiryDate || "MM/YY"}
              </div>
            </div>
          </div>
        </div>

        {/* Card Number */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Card Number</label>
          <Input
            type="text"
            placeholder="1234 5678 9012 3456"
            value={formData.cardNumber}
            onChange={(e) => handleInputChange("cardNumber", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
          />
        </div>

        {/* Card Holder Name */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Card Holder name</label>
          <Input
            type="text"
            placeholder="Cardholder Name"
            value={formData.cardHolderName}
            onChange={(e) => handleInputChange("cardHolderName", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
          />
        </div>

        {/* Expiry Date and CVV */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Expiry Date</label>
            <Input
              type="text"
              placeholder="MM/YYYY"
              value={formData.expiryDate}
              onChange={(e) => handleInputChange("expiryDate", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">CVV Code</label>
            <Input
              type="text"
              placeholder="CVV code"
              value={formData.cvvCode}
              onChange={(e) => handleInputChange("cvvCode", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
            />
          </div>
        </div>

        {/* Save Card */}
        <div className="flex items-center mb-6">
          <input
            type="checkbox"
            id="saveCard"
            checked={saveCard}
            onChange={(e) => setSaveCard(e.target.checked)}
            className="w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500"
          />
          <label htmlFor="saveCard" className="ml-2 text-sm text-gray-700">
            Save card information
          </label>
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