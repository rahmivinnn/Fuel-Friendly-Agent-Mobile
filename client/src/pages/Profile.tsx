import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeftIcon, ChevronRightIcon, EditIcon, CarIcon, TrophyIcon, TargetIcon } from "lucide-react";

export const Profile = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const profileStats = [
    { label: "Total Savings", value: "$342.50", icon: "💰", color: "bg-green-100 text-green-600" },
    { label: "Best Efficiency", value: "6.8 L/100km", icon: "🏆", color: "bg-yellow-100 text-yellow-600" },
    { label: "Total Distance", value: "12,450 km", icon: "🚗", color: "bg-blue-100 text-blue-600" },
    { label: "Fill-ups", value: "47", icon: "⛽", color: "bg-purple-100 text-purple-600" }
  ];

  const menuItems = [
    { title: "Vehicle Information", icon: CarIcon, path: "/vehicle-settings" },
    { title: "Achievements", icon: TrophyIcon, path: "/achievements" },
    { title: "Goals & Targets", icon: TargetIcon, path: "/goals" },
    { title: "Settings", icon: null, path: "/settings" },
    { title: "Help & Support", icon: null, path: "/help" },
    { title: "Privacy Policy", icon: null, path: "/privacy" },
    { title: "Delete Account", icon: null, path: "/delete-account", isDestructive: true }
  ];

  return (
    <div className="relative w-full min-h-screen bg-gray-50">

      {/* Header */}
      <div className="absolute top-[0px] left-0 right-0 bg-white px-4 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setLocation("/home")}
            className="flex items-center gap-2 text-gray-600"
          >
            <ChevronLeftIcon className="w-5 h-5" />
            <span className="text-sm">Back</span>
          </button>
          <h1 className="text-lg font-semibold text-gray-900">Profile</h1>
          <div className="w-8"></div>
        </div>
      </div>

      {/* Main Content */}
      <div className="absolute top-[70px] left-0 right-0 bottom-0 px-4 overflow-y-auto">
        <div className="space-y-6">
          {/* Profile Header */}
          <Card className="bg-white border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center text-2xl text-white">
                  👤
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-gray-900">John Doe</h2>
                  <p className="text-gray-600">john.doe@email.com</p>
                  <p className="text-sm text-gray-500 mt-1">Member since Jan 2024</p>
                </div>
                <button className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                  <EditIcon className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            {profileStats.map((stat, index) => (
              <Card key={index} className="bg-white border-0 shadow-sm">
                <CardContent className="p-4 text-center">
                  <div className={`w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center text-xl ${stat.color}`}>
                    {stat.icon}
                  </div>
                  <div className="text-lg font-bold text-gray-900 mb-1">{stat.value}</div>
                  <div className="text-xs text-gray-500">{stat.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Menu Items */}
          <Card className="bg-white border-0 shadow-sm">
            <CardContent className="p-0">
              {menuItems.map((item, index) => (
                <button
                  key={index}
                  onClick={() => setLocation(item.path)}
                  className={`w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors ${
                    index !== menuItems.length - 1 ? 'border-b border-gray-100' : ''
                  } ${item.isDestructive ? 'text-red-600' : 'text-gray-900'}`}
                >
                  <div className="flex items-center gap-3">
                    {item.icon && <item.icon className="w-5 h-5" />}
                    {!item.icon && <div className="w-5 h-5"></div>}
                    <span className="font-medium">{item.title}</span>
                  </div>
                  <ChevronRightIcon className="w-5 h-5 text-gray-400" />
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Logout Button */}
          <Button
            onClick={() => setLocation("/login")}
            variant="outline"
            className="w-full py-3 rounded-xl border-red-200 text-red-600 hover:bg-red-50"
          >
            Logout
          </Button>

          <div className="h-20"></div> {/* Spacer for bottom navigation */}
        </div>
      </div>
    </div>
  );
};