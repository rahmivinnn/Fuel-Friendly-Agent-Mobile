import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import logoImage from "@assets/Group 46102_1754631076447.png";
import bottomPattern from "@assets/noun-seamless-patternseamless-pattern-7487174 1_1754630716680.png";

export const AuthLanding = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const handleLogin = () => {
    setLocation("/login");
  };

  const handleSignUp = () => {
    setLocation("/register");
  };

  const handleGoogleAuth = () => {
    // TODO: Implement Google OAuth
    console.log("Google OAuth");
  };

  return (
    <div className="relative w-full min-h-screen bg-white overflow-hidden">
      {/* Top Green Curve */}
      <div className="absolute top-0 left-0 w-full h-64 z-0">
        <svg viewBox="0 0 400 250" className="w-full h-full" preserveAspectRatio="none">
          <path d="M0,0 L400,0 L400,150 Q300,200 200,150 Q100,100 0,150 Z" fill="#22c55e" />
        </svg>
      </div>

      {/* Bottom Green Curve with Hexagonal Pattern */}
      <div className="absolute bottom-0 left-0 w-full h-80 z-0">
        <svg viewBox="0 0 400 320" className="w-full h-full" preserveAspectRatio="none">
          <path d="M0,170 Q100,120 200,170 Q300,220 400,170 L400,320 L0,320 Z" fill="#22c55e" />
        </svg>
        
        {/* Hexagonal Pattern Image */}
        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md opacity-60">
          <img 
            src={bottomPattern} 
            alt="Hexagonal Pattern" 
            className="w-full h-auto"
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6">
        {/* Logo and App Name */}
        <div className="flex flex-col items-center gap-6 mb-16">
          <div className="w-64 h-20 flex items-center justify-center">
            <img 
              src="/attached_assets/agent-logo.png" 
              alt="FuelFriend Agent Logo" 
              className="w-24 h-24 object-contain"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full max-w-sm space-y-4">
          {/* Log in Button */}
          <Button
            onClick={handleLogin}
            className="w-full py-4 rounded-full bg-green-500 hover:bg-green-600 text-white font-semibold text-lg shadow-lg"
          >
            Log in
          </Button>

          {/* Sign up Button */}
          <Button
            onClick={handleSignUp}
            variant="outline"
            className="w-full py-4 rounded-full border-2 border-green-500 text-green-600 hover:bg-green-50 font-semibold text-lg"
          >
            Sign up
          </Button>

          {/* Or Divider */}
          <div className="flex items-center gap-4 py-2">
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
      </div>
    </div>
  );
};