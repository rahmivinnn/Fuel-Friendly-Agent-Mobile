import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeftIcon } from "lucide-react";

export const ForgetPassword = (): JSX.Element => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [, setLocation] = useLocation();

  const handleSendCode = async () => {
    if (!email) {
      setError("Please enter your email or phone number");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email })
      });

      const data = await response.json();

      if (data.success) {
        // Store identifier for next steps
        localStorage.setItem('resetIdentifier', email);
        
        setLocation("/verify-code");
      } else {
        setError(data.message || 'Failed to send reset code');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setLocation("/login");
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
        {/* Icon */}
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
          <svg className="w-10 h-10 text-green-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Forget Password</h1>
          <p className="text-gray-600 text-base leading-relaxed">
            Enter your email address and we'll send you a 4-digit verification code
          </p>
        </div>

        {/* Email Input */}
        <div className="w-full mb-8">
          <Input
            type="email"
            placeholder="Email or phone number"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(""); // Clear error when user types
            }}
            className="w-full px-4 py-4 rounded-full border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500 text-base"
          />
          {error && (
            <p className="text-red-500 text-sm mt-2 text-center">{error}</p>
          )}
        </div>

        {/* Send Code Button */}
        <Button
          onClick={handleSendCode}
          disabled={loading}
          className="w-full py-4 rounded-full bg-green-500 hover:bg-green-600 text-white font-semibold text-lg disabled:opacity-50"
        >
          {loading ? 'Sending...' : 'Send Code'}
        </Button>

        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mt-16 mb-4"></div>
      </div>
    </div>
  );
};