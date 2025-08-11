import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EyeIcon, EyeOffIcon, ChevronLeftIcon } from "lucide-react";

export const ResetPassword = (): JSX.Element => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [verifiedCode, setVerifiedCode] = useState("");
  const [, setLocation] = useLocation();

  useEffect(() => {
    const storedIdentifier = localStorage.getItem('resetIdentifier');
    const storedCode = localStorage.getItem('verifiedCode');
    
    if (!storedIdentifier || !storedCode) {
      setLocation('/forget-password');
      return;
    }
    
    setIdentifier(storedIdentifier);
    setVerifiedCode(storedCode);
  }, [setLocation]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleResetPassword = async () => {
    if (!formData.password || !formData.confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          identifier: identifier,
          code: verifiedCode,
          newPassword: formData.password
        })
      });

      const data = await response.json();

      if (data.success) {
        // Clear stored data
        localStorage.removeItem('resetIdentifier');
        localStorage.removeItem('verifiedCode');
        localStorage.removeItem('resetCode');
        
        setLocation("/password-reset-success");
      } else {
        setError(data.message || 'Failed to reset password');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setLocation("/verify-code");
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
            <circle cx="10" cy="12" r="1" fill="white" />
            <circle cx="8" cy="12" r="1" fill="white" />
            <circle cx="12" cy="12" r="1" fill="white" />
          </svg>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Reset Password</h1>
          <p className="text-gray-600 text-base">Reset Your Password</p>
        </div>

        {/* Password Form */}
        <div className="w-full space-y-4 mb-4">
          {/* Password Input */}
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={formData.password}
              onChange={(e) => {
                handleInputChange("password", e.target.value);
                setError(''); // Clear error when user types
              }}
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
              onChange={(e) => {
                handleInputChange("confirmPassword", e.target.value);
                setError(''); // Clear error when user types
              }}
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
        </div>
        
        {error && (
          <p className="text-red-500 text-sm mb-4 text-center">{error}</p>
        )}

        {/* Reset Password Button */}
        <Button
          onClick={handleResetPassword}
          disabled={loading}
          className="w-full py-4 rounded-full bg-green-500 hover:bg-green-600 text-white font-semibold text-lg disabled:opacity-50"
        >
          {loading ? 'Resetting...' : 'Reset Password'}
        </Button>

        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mt-16 mb-4"></div>
      </div>
    </div>
  );
};