import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeftIcon, CheckIcon } from "lucide-react";

export const NewCard = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    cardNumber: "",
    cardHolderName: "",
    expiryDate: "",
    cvvCode: ""
  });
  const [showSuccess, setShowSuccess] = useState(false);

  const handleBack = () => {
    setLocation("/manage-cards");
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddCard = () => {
    setShowSuccess(true);
    setTimeout(() => {
      setLocation("/manage-cards");
    }, 2000);
  };

  const isFormValid = formData.cardNumber && formData.cardHolderName && formData.expiryDate && formData.cvvCode;

  if (showSuccess) {
    return (
      <div className="relative w-full min-h-screen bg-white flex flex-col items-center justify-center">
        <div className="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center mb-8">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center">
            <CheckIcon className="w-12 h-12 text-white" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-3">Card Added Successfully</h2>
        <p className="text-gray-600 text-center">Your new payment method has been saved securely</p>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center p-4 bg-white">
        <button onClick={handleBack} className="mr-4">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">New card</h1>
      </div>

      <div className="px-4 pb-24">
        {/* Card Preview */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl p-6 mb-6 text-white relative overflow-hidden">
          {/* Mastercard pattern */}
          <div className="absolute top-4 right-4">
            <div className="flex">
              <div className="w-8 h-8 bg-red-500 rounded-full opacity-80"></div>
              <div className="w-8 h-8 bg-orange-400 rounded-full -ml-4 opacity-80"></div>
            </div>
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

        {/* Form Fields */}
        <div className="space-y-4">
          {/* Card Number */}
          <div>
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
          <div>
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
          <div className="grid grid-cols-2 gap-4">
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
        </div>

        {/* Add Card Button */}
        <div className="mt-8">
          <Button
            onClick={handleAddCard}
            disabled={!isFormValid}
            className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white py-3 rounded-xl text-lg font-semibold"
          >
            Add Card
          </Button>
        </div>
      </div>

      {/* Bottom Navigation Indicator */}
      <div className="w-32 h-1 bg-black rounded-full mx-auto mb-4"></div>
    </div>
  );
};