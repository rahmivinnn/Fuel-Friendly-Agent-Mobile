import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import logoImage from "@assets/Group 46102_1754631076447.png";

export const Login = (): JSX.Element => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [, setLocation] = useLocation();

  const handleLogin = () => {
    // TODO: Implement actual login logic
    setLocation("/agent-waiting");
  };

  const handleSignUp = () => {
    setLocation("/register");
  };

  const handleForgotPassword = () => {
    setLocation("/forget-password");
  };

  return (
    <div className="relative w-full min-h-screen bg-white">

      {/* Main Content */}
      <div className="flex flex-col w-full max-w-sm items-center gap-8 absolute top-[40px] left-1/2 transform -translate-x-1/2 px-4">
        {/* Header */}
        <div className="flex flex-col items-center gap-8">
          <div className="w-32 h-12 flex items-center justify-center">
            <img 
              src="/attached_assets/agent-logo.png" 
              alt="FuelFriend Agent Logo" 
              className="w-16 h-16 object-contain"
            />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome Back!</h1>
            <p className="text-gray-600">Sign in to your FuelFriend account</p>
          </div>
        </div>

        {/* Login Form */}
        <Card className="w-full border border-gray-200 shadow-sm">
          <CardHeader className="pb-4">
            <h2 className="text-lg font-semibold text-center">Sign In</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Email Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Email</label>
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Password</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                >
                  {showPassword ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Forgot Password */}
            <div className="text-right">
              <button 
                onClick={handleForgotPassword}
                className="text-sm text-green-500 hover:text-green-600"
              >
                Forgot Password?
              </button>
            </div>

            {/* Sign In Button */}
            <Button
              onClick={handleLogin}
              className="w-full py-3 rounded-xl bg-green-500 hover:bg-green-600 text-white font-medium"
            >
              Sign In
            </Button>
          </CardContent>
        </Card>

        {/* Sign Up Link */}
        <div className="text-center">
          <p className="text-gray-600">
            Don't have an account?{" "}
            <button
              onClick={handleSignUp}
              className="text-green-500 hover:text-green-600 font-medium"
            >
              Sign Up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};