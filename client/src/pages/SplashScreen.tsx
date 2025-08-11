import { useEffect } from "react";
import { useLocation } from "wouter";
import logoImage from "@assets/Group 46104_1754630714305.png";
import topPattern from "@assets/noun-seamless-patternseamless-pattern-7487174 2_1754630732291.png";
import bottomPattern from "@assets/noun-seamless-patternseamless-pattern-7487174 1_1754630716680.png";

export const SplashScreen = (): JSX.Element => {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const timer = setTimeout(() => {
      setLocation("/auth");
    }, 2500);

    return () => clearTimeout(timer);
  }, [setLocation]);

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-b from-[#22c55e] to-[#16a34a] flex flex-col items-center justify-center overflow-hidden">

      {/* Animated Hexagonal Pattern Top */}
      <div className="absolute -top-20 left-0 w-full h-80 opacity-60">
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-full max-w-md animate-bounce" style={{animationDuration: '4s'}}>
          <img 
            src={topPattern} 
            alt="Top Hexagonal Pattern" 
            className="w-full h-auto animate-pulse"
            style={{animationDelay: '0.5s'}}
          />
        </div>
      </div>

      {/* Logo and App Name */}
      <div className="flex flex-col items-center gap-6 z-10 animate-fade-in" style={{animationDelay: '0.5s'}}>
        <div className="w-80 h-40 flex items-center justify-center animate-pulse">
          <img 
            src="/attached_assets/agent-logo.png" 
            alt="FuelFriend Agent Logo" 
            className="w-32 h-32 object-contain"
          />
        </div>
      </div>

      {/* Animated Hexagonal Pattern Bottom */}
      <div className="absolute -bottom-20 left-0 w-full h-80 opacity-60">
        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md animate-bounce" style={{animationDuration: '4s', animationDelay: '1s'}}>
          <img 
            src={bottomPattern} 
            alt="Bottom Hexagonal Pattern" 
            className="w-full h-auto animate-pulse"
            style={{animationDelay: '1.5s'}}
          />
        </div>
      </div>

      {/* Loading indicator */}
      <div className="absolute bottom-20 flex flex-col items-center gap-4 z-10">
        <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
      </div>
      
    </div>
  );
};