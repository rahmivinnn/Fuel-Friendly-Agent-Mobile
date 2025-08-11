import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronRightIcon, ChevronLeftIcon } from "lucide-react";

export const Onboarding = (): JSX.Element => {
  const [currentStep, setCurrentStep] = useState(0);
  const [, setLocation] = useLocation();

  const onboardingSteps = [
    {
      title: "Track Your Fuel",
      description: "Keep track of your fuel expenses and consumption patterns with ease.",
      icon: "⛽",
      color: "from-blue-500 to-blue-600"
    },
    {
      title: "Smart Analytics",
      description: "Get insights into your driving habits and fuel efficiency to save money.",
      icon: "📊",
      color: "from-green-500 to-green-600"
    },
    {
      title: "Find Best Prices",
      description: "Discover the cheapest fuel stations near you and plan your route.",
      icon: "💰",
      color: "from-purple-500 to-purple-600"
    }
  ];

  const handleNext = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setLocation("/auth");
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    setLocation("/auth");
  };

  return (
    <div className="relative w-full min-h-screen bg-white">

      {/* Skip Button */}
      <button
        onClick={handleSkip}
        className="absolute top-16 right-4 text-gray-500 text-sm font-medium"
      >
        Skip
      </button>

      {/* Main Content */}
      <div className="flex flex-col w-full max-w-sm items-center gap-8 absolute top-[60px] left-1/2 transform -translate-x-1/2 px-4">
        {/* Progress Indicators */}
        <div className="flex items-center gap-2">
          {onboardingSteps.map((_, index) => (
            <div
              key={index}
              className={`h-2 w-8 rounded-full transition-colors ${
                index === currentStep ? "bg-blue-500" : "bg-gray-200"
              }`}
            />
          ))}
        </div>

        {/* Content Card */}
        <Card className="w-full border-none shadow-none bg-transparent">
          <CardContent className="p-0 flex flex-col items-center gap-8">
            {/* Icon */}
            <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${onboardingSteps[currentStep].color} flex items-center justify-center text-6xl shadow-lg`}>
              {onboardingSteps[currentStep].icon}
            </div>

            {/* Text Content */}
            <div className="flex flex-col items-center gap-4 text-center">
              <h2 className="text-2xl font-bold text-gray-900">
                {onboardingSteps[currentStep].title}
              </h2>
              <p className="text-gray-600 text-base leading-relaxed px-4">
                {onboardingSteps[currentStep].description}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Navigation Buttons */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 w-full max-w-sm px-4 flex items-center justify-between">
        {currentStep > 0 ? (
          <Button
            onClick={handleBack}
            variant="outline"
            className="flex items-center gap-2 px-6 py-3 rounded-full"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            Back
          </Button>
        ) : (
          <div></div>
        )}

        <Button
          onClick={handleNext}
          className="flex items-center gap-2 px-8 py-3 rounded-full bg-blue-500 hover:bg-blue-600"
        >
          {currentStep < onboardingSteps.length - 1 ? "Next" : "Get Started"}
          <ChevronRightIcon className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};