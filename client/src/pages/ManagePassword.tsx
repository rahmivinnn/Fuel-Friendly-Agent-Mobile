import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeftIcon, EyeIcon, EyeOffIcon, CheckIcon } from "lucide-react";

export const ManagePassword = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
  });
  const [showSuccess, setShowSuccess] = useState(false);

  const handleBack = () => {
    setLocation("/enhanced-profile");
  };

  const handlePasswordChange = (field: string, value: string) => {
    setPasswords(prev => ({ ...prev, [field]: value }));
  };

  const togglePasswordVisibility = (field: keyof typeof showPasswords) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleChangePassword = () => {
    if (passwords.new === passwords.confirm && passwords.new.length >= 8) {
      setShowSuccess(true);
      setTimeout(() => {
        setLocation("/enhanced-profile");
      }, 2000);
    }
  };

  const isValidPassword = passwords.new.length >= 8;
  const passwordsMatch = passwords.new === passwords.confirm;
  const canSubmit = passwords.current && isValidPassword && passwordsMatch;

  if (showSuccess) {
    return (
      <div className="relative w-full min-h-screen bg-white flex flex-col items-center justify-center">
        <div className="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center mb-8">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center">
            <CheckIcon className="w-12 h-12 text-white" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-3">Your password has been changed successfully</h2>
        <p className="text-gray-600 text-center">Please log in again with your new password</p>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center p-4 bg-white">
        <button onClick={handleBack} className="mr-4">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Manage Password</h1>
      </div>

      <div className="px-4 pb-24">
        <div className="space-y-6">
          {/* Current Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
            <div className="relative">
              <Input
                type={showPasswords.current ? "text" : "password"}
                placeholder="Enter current password"
                value={passwords.current}
                onChange={(e) => handlePasswordChange("current", e.target.value)}
                className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility("current")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showPasswords.current ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
            <div className="relative">
              <Input
                type={showPasswords.new ? "text" : "password"}
                placeholder="Enter new password"
                value={passwords.new}
                onChange={(e) => handlePasswordChange("new", e.target.value)}
                className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility("new")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showPasswords.new ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
              </button>
            </div>
            <div className="mt-2 space-y-1">
              <div className={`flex items-center text-sm ${isValidPassword ? 'text-green-600' : 'text-gray-500'}`}>
                <div className={`w-2 h-2 rounded-full mr-2 ${isValidPassword ? 'bg-green-600' : 'bg-gray-300'}`}></div>
                At least 8 characters
              </div>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
            <div className="relative">
              <Input
                type={showPasswords.confirm ? "text" : "password"}
                placeholder="Confirm new password"
                value={passwords.confirm}
                onChange={(e) => handlePasswordChange("confirm", e.target.value)}
                className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-300 focus:border-green-500 focus:ring-1 focus:ring-green-500"
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility("confirm")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showPasswords.confirm ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
              </button>
            </div>
            {passwords.confirm && (
              <div className={`mt-2 flex items-center text-sm ${passwordsMatch ? 'text-green-600' : 'text-red-600'}`}>
                <div className={`w-2 h-2 rounded-full mr-2 ${passwordsMatch ? 'bg-green-600' : 'bg-red-600'}`}></div>
                {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
              </div>
            )}
          </div>

          {/* Change Password Button */}
          <div className="mt-8">
            <Button
              onClick={handleChangePassword}
              disabled={!canSubmit}
              className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white py-3 rounded-xl text-lg font-semibold"
            >
              Password Change
            </Button>
          </div>
        </div>
      </div>

      {/* Bottom Navigation Indicator */}
      <div className="w-32 h-1 bg-black rounded-full mx-auto mb-4"></div>
    </div>
  );
};