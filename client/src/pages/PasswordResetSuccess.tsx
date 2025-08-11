import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "lucide-react";

export const PasswordResetSuccess = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const handleGoToHome = () => {
    setLocation("/home");
  };

  const handleBack = () => {
    setLocation("/reset-password");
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
      <div className="flex flex-col w-full max-w-sm items-center gap-6 absolute top-[80px] left-1/2 transform -translate-x-1/2 px-4">
        {/* Success Icon */}
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Password Reset Successfully</h1>
          <p className="text-gray-600 text-base leading-relaxed">
            Your Password has been changed successfully
          </p>
        </div>

        {/* Go to Home Button */}
        <Button
          onClick={handleGoToHome}
          className="w-full py-4 rounded-full bg-green-500 hover:bg-green-600 text-white font-semibold text-lg mb-12"
        >
          Go to Home
        </Button>

        {/* Illustration */}
        <div className="flex items-end justify-center mb-8">
          {/* Person illustration */}
          <div className="relative">
            <div className="w-12 h-20 bg-green-500 rounded-t-full relative">
              {/* Head */}
              <div className="w-8 h-8 bg-yellow-200 rounded-full absolute -top-4 left-1/2 transform -translate-x-1/2 border-2 border-yellow-300">
                <div className="w-2 h-1 bg-yellow-600 rounded-full absolute top-2 left-1"></div>
                <div className="w-2 h-1 bg-yellow-600 rounded-full absolute top-2 right-1"></div>
              </div>
              {/* Hair */}
              <div className="w-6 h-3 bg-gray-800 rounded-t-full absolute -top-6 left-1/2 transform -translate-x-1/2"></div>
            </div>
            {/* Legs */}
            <div className="flex gap-1 justify-center mt-1">
              <div className="w-2 h-8 bg-gray-800 rounded-b-full"></div>
              <div className="w-2 h-8 bg-gray-800 rounded-b-full"></div>
            </div>
          </div>
          
          {/* Phone illustration */}
          <div className="ml-8">
            <div className="w-20 h-32 bg-gray-200 rounded-2xl border-4 border-gray-300 relative">
              {/* Screen */}
              <div className="w-16 h-28 bg-white rounded-xl absolute top-2 left-2">
                {/* Status bars */}
                <div className="w-12 h-1 bg-gray-200 rounded absolute top-2 left-2"></div>
                <div className="w-8 h-1 bg-gray-200 rounded absolute top-4 left-2"></div>
                <div className="w-10 h-1 bg-gray-200 rounded absolute top-6 left-2"></div>
                
                {/* Check mark */}
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center absolute bottom-4 right-2">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
              {/* Home indicator */}
              <div className="w-8 h-1 bg-gray-400 rounded-full absolute bottom-1 left-1/2 transform -translate-x-1/2"></div>
            </div>
          </div>
        </div>

        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mt-8 mb-4"></div>
      </div>
    </div>
  );
};