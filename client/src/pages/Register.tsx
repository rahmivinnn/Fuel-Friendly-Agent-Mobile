import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EyeIcon, EyeOffIcon, ChevronLeftIcon } from "lucide-react";
import logoImage from "@assets/Group 46102_1754631076447.png";
import carImage from "@assets/Vector_1754631639091.png";

export const Register = (): JSX.Element => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: ""
  });
  const [, setLocation] = useLocation();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleRegister = () => {
    // TODO: Implement actual registration logic
    setLocation("/agent-waiting");
  };

  const handleBackToLogin = () => {
    setLocation("/auth");
  };

  const handleGoogleAuth = () => {
    // TODO: Implement Google OAuth
    console.log("Google OAuth");
  };

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Back Button */}
      <button
        onClick={handleBackToLogin}
        className="absolute top-8 left-4 flex items-center gap-2 text-gray-600 z-10"
      >
        <ChevronLeftIcon className="w-5 h-5" />
        <span className="text-sm font-medium">Back</span>
      </button>

      {/* Main Content */}
      <div className="flex flex-col w-full max-w-sm items-center gap-6 absolute top-[20px] left-1/2 transform -translate-x-1/2 px-4">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3 mt-16">
          <div className="w-48 h-12 flex items-center justify-center">
            <img 
              src="/attached_assets/agent-logo.png" 
              alt="FuelFriend Agent Logo" 
              className="w-20 h-20 object-contain"
            />
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-gray-900 mt-4">Registration</h2>

        {/* Progress Indicator with Car */}
        <div className="flex items-center gap-4 w-full justify-center mt-2">
          <div className="flex items-center">
            <div className="relative">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                currentStep >= 1 ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {currentStep === 1 ? (
                  <img 
                    src={carImage} 
                    alt="Car Step 1" 
                    className="w-6 h-6 object-contain"
                  />
                ) : '1'}
              </div>
            </div>
            <div className={`w-16 h-0.5 mx-2 ${
              currentStep >= 2 ? 'bg-green-300' : 'bg-gray-200'
            }`}></div>
          </div>
          <div className="flex items-center">
            <div className="relative">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                currentStep >= 2 ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {currentStep === 2 ? (
                  <img 
                    src={carImage} 
                    alt="Car Step 2" 
                    className="w-6 h-6 object-contain"
                  />
                ) : '2'}
              </div>
            </div>
            <div className={`w-16 h-0.5 mx-2 ${
              currentStep >= 3 ? 'bg-green-300' : 'bg-gray-200'
            }`}></div>
          </div>
          <div className="relative">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
              currentStep >= 3 ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
            }`}>
              {currentStep === 3 ? (
                <img 
                  src={carImage} 
                  alt="Car Step 3" 
                  className="w-6 h-6 object-contain"
                />
              ) : '3'}
            </div>
          </div>
        </div>

        {/* Registration Form */}
        <div className="w-full space-y-4">
          {/* Full Name Input */}
          <Input
            type="text"
            placeholder="Full Name"
            value={formData.fullName}
            onChange={(e) => handleInputChange("fullName", e.target.value)}
            className="w-full px-4 py-4 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
          />

          {/* Email Input */}
          <Input
            type="email"
            placeholder="Email address"
            value={formData.email}
            onChange={(e) => handleInputChange("email", e.target.value)}
            className="w-full px-4 py-4 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
          />

          {/* Phone Number Input */}
          <Input
            type="tel"
            placeholder="Phone Number"
            value={formData.phoneNumber}
            onChange={(e) => handleInputChange("phoneNumber", e.target.value)}
            className="w-full px-4 py-4 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
          />

          {/* Password Input */}
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={formData.password}
              onChange={(e) => handleInputChange("password", e.target.value)}
              className="w-full px-4 py-4 pr-12 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
            >
              {showPassword ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
            </button>
          </div>

          {/* Confirm Password Input */}
          <div className="relative">
            <Input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
              className="w-full px-4 py-4 pr-12 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
            >
              {showConfirmPassword ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
            </button>
          </div>

          {/* Next Button */}
          <Button
            onClick={handleRegister}
            className="w-full py-4 rounded-full bg-green-500 hover:bg-green-600 text-white font-semibold text-lg mt-6"
          >
            Next
          </Button>

          {/* Or Divider */}
          <div className="flex items-center gap-4 py-4">
            <div className="flex-1 h-px bg-gray-300"></div>
            <span className="text-gray-500 font-medium">Or</span>
            <div className="flex-1 h-px bg-gray-300"></div>
          </div>

          {/* Continue with Google Button */}
          <Button
            onClick={handleGoogleAuth}
            variant="outline"
            className="w-full py-4 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold text-lg flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </Button>
        </div>

        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mt-8 mb-4"></div>
      </div>
    </div>
  );
};