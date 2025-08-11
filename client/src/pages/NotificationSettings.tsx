import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon } from "lucide-react";

interface NotificationSetting {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
}

export const NotificationSettings = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [settings, setSettings] = useState<NotificationSetting[]>([
    {
      id: "order_updates",
      title: "Order Updates",
      description: "Get notified about order status changes",
      enabled: true
    },
    {
      id: "payment_confirmations", 
      title: "Payment Confirmations",
      description: "Receive payment and transaction confirmations",
      enabled: true
    },
    {
      id: "delivery_notifications",
      title: "Delivery Notifications", 
      description: "Get alerts when your fuel is being delivered",
      enabled: true
    },
    {
      id: "promotional_offers",
      title: "Promotional Offers",
      description: "Receive special offers and discounts",
      enabled: false
    },
    {
      id: "driver_updates",
      title: "Driver Updates",
      description: "Get updates from your assigned Fuel Friend",
      enabled: true
    },
    {
      id: "safety_alerts",
      title: "Safety Alerts", 
      description: "Important safety and security notifications",
      enabled: true
    }
  ]);

  const handleBack = () => {
    setLocation("/settings");
  };

  const toggleSetting = (id: string) => {
    setSettings(prev => prev.map(setting => 
      setting.id === id 
        ? { ...setting, enabled: !setting.enabled }
        : setting
    ));
  };

  return (
    <div className="relative w-full min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-4">
        <div className="flex items-center">
          <button 
            onClick={handleBack}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors mr-3"
          >
            <ArrowLeftIcon className="w-6 h-6 text-gray-600" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">Notification Settings</h1>
        </div>
      </div>

      <div className="px-4 py-6">
        {/* Description */}
        <div className="bg-blue-50 rounded-2xl p-4 mb-6">
          <h3 className="font-semibold text-blue-900 mb-2">📱 Stay Updated</h3>
          <p className="text-blue-700 text-sm">
            Customize your notification preferences to stay informed about your fuel deliveries and account activities.
          </p>
        </div>

        {/* Notification Settings List */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {settings.map((setting, index) => (
            <div key={setting.id} className={`p-4 ${index < settings.length - 1 ? 'border-b border-gray-100' : ''}`}>
              <div className="flex items-center justify-between">
                <div className="flex-1 mr-4">
                  <h3 className="font-medium text-gray-900 mb-1">{setting.title}</h3>
                  <p className="text-sm text-gray-600">{setting.description}</p>
                </div>
                <button
                  onClick={() => toggleSetting(setting.id)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 ${
                    setting.enabled ? 'bg-green-500' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      setting.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Additional Options */}
        <div className="mt-6">
          <h3 className="font-semibold text-gray-900 mb-4">Notification Methods</h3>
          
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Push Notifications</h4>
                  <p className="text-sm text-gray-600">Receive notifications on your device</p>
                </div>
                <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-green-500">
                  <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">SMS Notifications</h4>
                  <p className="text-sm text-gray-600">Get updates via text message</p>
                </div>
                <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-gray-300">
                  <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-1" />
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Email Notifications</h4>
                  <p className="text-sm text-gray-600">Receive email confirmations</p>
                </div>
                <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-green-500">
                  <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="mt-8">
          <Button 
            onClick={handleBack}
            className="w-full bg-green-500 hover:bg-green-600 text-white py-3 rounded-xl font-medium"
          >
            ✅ Save Preferences
          </Button>
        </div>
      </div>
    </div>
  );
};