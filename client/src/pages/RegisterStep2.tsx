import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeftIcon, PlusIcon } from "lucide-react";

export const RegisterStep2 = (): JSX.Element => {
  const [formData, setFormData] = useState({
    vehicleBrand: "",
    vehicleColor: "",
    licenseNumber: "",
    fuelType: ""
  });
  const [, setLocation] = useLocation();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    // Redirect to face verification for fuel agent registration
    setLocation("/face-verification");
  };

  const handleBack = () => {
    setLocation("/register");
  };

  const handleAddVehicle = () => {
    // TODO: Add vehicle functionality
    console.log("Add vehicle");
  };

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Back Button */}
      <button
        onClick={handleBack}
        className="absolute top-8 left-4 flex items-center gap-2 text-gray-600 z-10"
      >
        <ChevronLeftIcon className="w-5 h-5" />
      </button>

      {/* Main Content */}
      <div className="flex flex-col w-full max-w-sm items-center gap-6 absolute top-[20px] left-1/2 transform -translate-x-1/2 px-4">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3 mt-16">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center border-2 border-green-200">
            <svg viewBox="0 0 24 24" className="w-8 h-8 text-green-500" fill="currentColor">
              <path d="M12 2c-1.1 0-2 .9-2 2 0 2 2 4 2 4s2-2 2-4c0-1.1-.9-2-2-2z"/>
              <path d="M12 8c-3.3 0-6 2.7-6 6 0 3.3 2.7 6 6 6s6-2.7 6-6c0-3.3-2.7-6-6-6zm0 10c-2.2 0-4-1.8-4-4 0-2.2 1.8-4 4-4s4 1.8 4 4c0 2.2-1.8 4-4 4z"/>
              <circle cx="12" cy="14" r="3" opacity="0.7"/>
            </svg>
          </div>
          <h1 className="text-lg font-bold text-green-600 tracking-wider">FUELFRIENDLY</h1>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-gray-900 mt-4">Registration</h2>

        {/* Progress Indicator */}
        <div className="flex items-center gap-4 w-full justify-center mt-2">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="w-16 h-0.5 bg-green-300 mx-2"></div>
          </div>
          <div className="flex items-center">
            <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white font-bold">
              2
            </div>
            <div className="w-16 h-0.5 bg-gray-200 mx-2"></div>
          </div>
          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 font-bold">
            3
          </div>
        </div>

        {/* Car Icon */}
        <div className="text-3xl mb-2">🚗</div>

        {/* Vehicle Form */}
        <div className="w-full space-y-4">
          {/* Vehicle Brand */}
          <Input
            type="text"
            placeholder="Vehicle Brand"
            value={formData.vehicleBrand}
            onChange={(e) => handleInputChange("vehicleBrand", e.target.value)}
            className="w-full px-4 py-4 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
          />

          {/* Vehicle Color */}
          <Input
            type="text"
            placeholder="Vehicle Color"
            value={formData.vehicleColor}
            onChange={(e) => handleInputChange("vehicleColor", e.target.value)}
            className="w-full px-4 py-4 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
          />

          {/* License Number */}
          <Input
            type="text"
            placeholder="License Number"
            value={formData.licenseNumber}
            onChange={(e) => handleInputChange("licenseNumber", e.target.value)}
            className="w-full px-4 py-4 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
          />

          {/* Fuel Type */}
          <Select value={formData.fuelType} onValueChange={(value) => handleInputChange("fuelType", value)}>
            <SelectTrigger className="w-full px-4 py-4 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base">
              <SelectValue placeholder="Fuel type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gasoline">Gasoline</SelectItem>
              <SelectItem value="diesel">Diesel</SelectItem>
              <SelectItem value="hybrid">Hybrid</SelectItem>
              <SelectItem value="electric">Electric</SelectItem>
            </SelectContent>
          </Select>

          {/* Add Vehicle Button */}
          <Button
            onClick={handleAddVehicle}
            variant="outline"
            className="w-full py-4 rounded-full border border-gray-300 text-green-500 hover:bg-green-50 font-semibold text-base flex items-center justify-center gap-2"
          >
            <PlusIcon className="w-5 h-5" />
            Add Vehicle
          </Button>

          {/* Next Button */}
          <Button
            onClick={handleNext}
            className="w-full py-4 rounded-full bg-green-500 hover:bg-green-600 text-white font-semibold text-lg mt-6"
          >
            Next
          </Button>
        </div>

        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mt-8 mb-4"></div>
      </div>
    </div>
  );
};