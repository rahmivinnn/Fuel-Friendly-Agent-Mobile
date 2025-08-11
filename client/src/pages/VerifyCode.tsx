import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "lucide-react";

export const VerifyCode = (): JSX.Element => {
  const [code, setCode] = useState(["", "", "", ""]);
  const [timer, setTimer] = useState(59);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [, setLocation] = useLocation();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Get identifier from localStorage on mount
  useEffect(() => {
    const storedIdentifier = localStorage.getItem('resetIdentifier');
    if (storedIdentifier) {
      setIdentifier(storedIdentifier);
    } else {
      setLocation('/forget-password');
    }
  }, [setLocation]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) return;
    
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto focus next input
    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const codeString = code.join('');
    
    if (codeString.length !== 4) {
      setError('Please enter complete 4-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/verify-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          identifier: identifier,
          code: codeString 
        })
      });

      const data = await response.json();

      if (data.success) {
        // Store verified code for password reset
        localStorage.setItem('verifiedCode', codeString);
        setLocation("/reset-password");
      } else {
        setError(data.message || 'Invalid verification code');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setLocation("/forget-password");
  };

  const handleResend = async () => {
    if (!identifier) return;
    
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier })
      });

      const data = await response.json();
      
      if (data.success) {
        setTimer(59);
        setCode(["", "", "", ""]);
        setError('');
        
        // Email sent - no need to show code for real implementation
      }
    } catch (error) {
      setError('Failed to resend code');
    }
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
            <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
            <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
          </svg>
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Verify code</h1>
          <p className="text-gray-600 text-base leading-relaxed">
            Check your email for the 4-digit verification code sent to {identifier}
          </p>
        </div>

        {/* Code Input */}
        <div className="flex gap-4 mb-4">
          {code.map((digit, index) => (
            <input
              key={index}
              ref={(ref) => (inputRefs.current[index] = ref)}
              type="text"
              maxLength={1}
              value={digit}
              onChange={(e) => {
                handleCodeChange(index, e.target.value);
                setError(''); // Clear error when user types
              }}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="w-14 h-14 text-center text-xl font-semibold border-2 border-green-300 rounded-xl focus:border-green-500 focus:outline-none"
            />
          ))}
        </div>
        
        {error && (
          <p className="text-red-500 text-sm mb-4 text-center">{error}</p>
        )}

        {/* Verify Button */}
        <Button
          onClick={handleVerify}
          disabled={loading}
          className="w-full py-4 rounded-full bg-green-500 hover:bg-green-600 text-white font-semibold text-lg mb-8 disabled:opacity-50"
        >
          {loading ? 'Verifying...' : 'Verify'}
        </Button>

        {/* Resend Section */}
        <div className="text-center space-y-2">
          <p className="text-gray-600">Haven't received the verification code?</p>
          <button
            onClick={handleResend}
            className="text-green-500 hover:text-green-600 font-medium"
            disabled={timer > 0}
          >
            Resend
          </button>
          {timer > 0 && (
            <p className="text-gray-400 text-sm">{timer}s</p>
          )}
        </div>

        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mt-16 mb-4"></div>
      </div>
    </div>
  );
};