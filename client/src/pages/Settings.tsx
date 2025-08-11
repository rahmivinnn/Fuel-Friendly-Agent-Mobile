import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/contexts/ThemeContext";
import { ChevronLeftIcon, ChevronRightIcon, BellIcon, ShieldIcon, PaletteIcon, LanguagesIcon } from "lucide-react";

export const Settings = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const [autoSync, setAutoSync] = useState(true);

  const settingsGroups = [
    {
      title: "Preferences",
      items: [
        {
          title: "Notification Settings",
          description: "Manage notification preferences",
          icon: BellIcon,
          type: "navigation",
          path: "/notification-settings"
        },
        {
          title: "Dark Mode",
          description: "Use dark theme",
          icon: PaletteIcon,
          type: "toggle",
          value: isDarkMode,
          onChange: toggleDarkMode
        },
        {
          title: "Auto Sync",
          description: "Automatically sync data",
          icon: null,
          type: "toggle",
          value: autoSync,
          onChange: setAutoSync
        }
      ]
    },
    {
      title: "Account",
      items: [
        {
          title: "My Profile",
          description: "Edit personal information",
          icon: null,
          type: "navigation",
          path: "/enhanced-profile"
        },
        {
          title: "Manage Cards",
          description: "Payment methods and cards",
          icon: null,
          type: "navigation",
          path: "/manage-cards"
        },
        {
          title: "My Orders",
          description: "View order history",
          icon: null,
          type: "navigation",
          path: "/my-orders"
        },
        {
          title: "Privacy & Security",
          description: "Manage your privacy settings",
          icon: ShieldIcon,
          type: "navigation",
          path: "/privacy-settings"
        },
        {
          title: "Language",
          description: "English",
          icon: LanguagesIcon,
          type: "navigation",
          path: "/language-settings"
        },
        {
          title: "Vehicle Settings",
          description: "Manage your vehicles",
          icon: null,
          type: "navigation",
          path: "/vehicle-settings"
        }
      ]
    },
    {
      title: "Support",
      items: [
        {
          title: "Support & Help",
          description: "Get help and support",
          icon: null,
          type: "navigation",
          path: "/support-help"
        },
        {
          title: "Contact Us",
          description: "Send feedback or report issues",
          icon: null,
          type: "navigation",
          path: "/contact"
        },
        {
          title: "About",
          description: "App version and information",
          icon: null,
          type: "navigation",
          path: "/about"
        }
      ]
    }
  ];

  return (
    <div className="relative w-full min-h-screen bg-gray-50 dark:bg-gray-900">

      {/* Header */}
      <div className="absolute top-[0px] left-0 right-0 bg-white dark:bg-gray-800 px-4 py-4 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setLocation("/home")}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-300"
          >
            <ChevronLeftIcon className="w-5 h-5" />
            <span className="text-sm">Back</span>
          </button>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Settings</h1>
          <div className="w-8"></div>
        </div>
      </div>

      {/* Main Content */}
      <div className="absolute top-[70px] left-0 right-0 bottom-0 px-4 overflow-y-auto">
        <div className="space-y-6">
          {settingsGroups.map((group, groupIndex) => (
            <div key={groupIndex}>
              <h2 className="text-sm font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-3 px-2">
                {group.title}
              </h2>
              <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
                <CardContent className="p-0">
                  {group.items.map((item, itemIndex) => (
                    <div
                      key={itemIndex}
                      className={`flex items-center justify-between p-4 ${
                        itemIndex !== group.items.length - 1 ? 'border-b border-gray-100 dark:border-gray-700' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 flex-1">
                        {item.icon && <item.icon className="w-5 h-5 text-gray-600 dark:text-gray-400" />}
                        {!item.icon && <div className="w-5 h-5"></div>}
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 dark:text-white">{item.title}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{item.description}</div>
                        </div>
                      </div>
                      
                      {item.type === "toggle" && 'value' in item && 'onChange' in item && (
                        <Switch
                          checked={item.value}
                          onCheckedChange={item.onChange}
                        />
                      )}
                      
                      {item.type === "navigation" && 'path' in item && (
                        <button
                          onClick={() => setLocation(item.path)}
                          className="flex items-center"
                        >
                          <ChevronRightIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                        </button>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          ))}

          {/* Danger Zone */}
          <div>
            <h2 className="text-sm font-semibold text-red-600 uppercase tracking-wide mb-3 px-2">
              Danger Zone
            </h2>
            <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
              <CardContent className="p-4">
                <button
                  onClick={() => setLocation("/delete-account")}
                  className="w-full flex items-center justify-between text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 flex items-center justify-center">
                      <img
                        className="w-4 h-4"
                        alt="Danger"
                        src="/figmaAssets/vuesax-linear-danger.svg"
                      />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Delete Account</div>
                      <div className="text-sm text-red-500">Permanently delete your account</div>
                    </div>
                  </div>
                  <ChevronRightIcon className="w-5 h-5 text-red-400" />
                </button>
              </CardContent>
            </Card>
          </div>

          <div className="h-20"></div> {/* Spacer */}
        </div>
      </div>
    </div>
  );
};