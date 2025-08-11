import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PlusIcon, TrendingUpIcon, MapPinIcon, SettingsIcon, UserIcon, BarChart3Icon } from "lucide-react";

export const Home = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const stats = [
    { label: "This Month", value: "$240.50", icon: "💰", change: "+12%" },
    { label: "Avg. Price/L", value: "$1.45", icon: "⛽", change: "-3%" },
    { label: "Distance", value: "1,205 km", icon: "🚗", change: "+8%" },
    { label: "Efficiency", value: "8.2 L/100km", icon: "📊", change: "+5%" }
  ];

  const recentFillUps = [
    { date: "Today", station: "Shell Station", amount: "$45.80", liters: "31.6L" },
    { date: "3 days ago", station: "Exxon Mobile", amount: "$52.30", liters: "36.2L" },
    { date: "1 week ago", station: "Chevron", amount: "$48.90", liters: "33.8L" }
  ];

  return (
    <div className="relative w-full min-h-screen bg-gray-50">

      {/* Header */}
      <div className="absolute top-[10px] left-0 right-0 bg-white px-4 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Good Morning! 👋</h1>
            <p className="text-gray-600 text-sm">Ready to track your fuel?</p>
          </div>
          <button
            onClick={() => setLocation("/profile")}
            className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center"
          >
            <UserIcon className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="absolute top-[90px] left-0 right-0 bottom-[80px] px-4 overflow-y-auto">
        <div className="space-y-6">
          {/* Quick Action Button */}
          <Button
            onClick={() => setLocation("/fuel-tracking")}
            className="w-full py-4 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center gap-3 text-lg font-medium"
          >
            <PlusIcon className="w-6 h-6" />
            Add Fill-Up
          </Button>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            {stats.map((stat, index) => (
              <Card key={index} className="bg-white border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{stat.icon}</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      stat.change.startsWith('+') ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                    }`}>
                      {stat.change}
                    </span>
                  </div>
                  <div className="text-lg font-bold text-gray-900 mb-1">{stat.value}</div>
                  <div className="text-xs text-gray-500">{stat.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Recent Fill-ups */}
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Recent Fill-ups</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setLocation("/fuel-tracking")}
                  className="text-blue-500"
                >
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentFillUps.map((fillUp, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-xl">⛽</span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900 text-sm">{fillUp.station}</div>
                      <div className="text-xs text-gray-500">{fillUp.date}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-gray-900 text-sm">{fillUp.amount}</div>
                    <div className="text-xs text-gray-500">{fillUp.liters}</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-2">
        <div className="flex items-center justify-around">
          <button className="flex flex-col items-center gap-1 py-2 px-3 text-blue-500">
            <div className="w-6 h-6 text-2xl">🏠</div>
            <span className="text-xs font-medium">Home</span>
          </button>
          
          <button
            onClick={() => setLocation("/fuel-tracking")}
            className="flex flex-col items-center gap-1 py-2 px-3 text-gray-500"
          >
            <BarChart3Icon className="w-6 h-6" />
            <span className="text-xs">Tracking</span>
          </button>
          
          <button className="flex flex-col items-center gap-1 py-2 px-3 text-gray-500">
            <MapPinIcon className="w-6 h-6" />
            <span className="text-xs">Stations</span>
          </button>
          
          <button
            onClick={() => setLocation("/settings")}
            className="flex flex-col items-center gap-1 py-2 px-3 text-gray-500"
          >
            <SettingsIcon className="w-6 h-6" />
            <span className="text-xs">Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
};