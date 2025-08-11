import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeftIcon, PlusIcon, CalendarIcon, MapPinIcon, TrendingUpIcon } from "lucide-react";

export const FuelTracking = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    amount: "",
    liters: "",
    pricePerLiter: "",
    station: "",
    odometer: "",
    date: new Date().toISOString().split('T')[0]
  });

  const fuelHistory = [
    {
      id: 1,
      date: "2024-01-15",
      station: "Shell Station",
      amount: 45.80,
      liters: 31.6,
      pricePerLiter: 1.45,
      odometer: 15420,
      efficiency: 8.2
    },
    {
      id: 2,
      date: "2024-01-12",
      station: "Exxon Mobile",
      amount: 52.30,
      pricePerLiter: 1.44,
      liters: 36.2,
      odometer: 15150,
      efficiency: 7.9
    },
    {
      id: 3,
      date: "2024-01-08",
      station: "Chevron",
      amount: 48.90,
      liters: 33.8,
      pricePerLiter: 1.46,
      odometer: 14890,
      efficiency: 8.5
    }
  ];

  const monthlyStats = [
    { month: "Jan", amount: 240.50, liters: 165.8, efficiency: 8.2 },
    { month: "Dec", amount: 255.30, liters: 172.4, efficiency: 7.9 },
    { month: "Nov", amount: 268.90, liters: 178.2, efficiency: 8.1 }
  ];

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddFillUp = () => {
    // TODO: Implement actual add logic
    setShowAddForm(false);
    setFormData({
      amount: "",
      liters: "",
      pricePerLiter: "",
      station: "",
      odometer: "",
      date: new Date().toISOString().split('T')[0]
    });
  };

  if (showAddForm) {
    return (
      <div className="relative w-full min-h-screen bg-white">

        {/* Header */}
        <div className="absolute top-[0px] left-0 right-0 bg-white px-4 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowAddForm(false)}
              className="flex items-center gap-2 text-gray-600"
            >
              <ChevronLeftIcon className="w-5 h-5" />
              <span className="text-sm">Cancel</span>
            </button>
            <h1 className="text-lg font-semibold text-gray-900">Add Fill-Up</h1>
            <div className="w-8"></div>
          </div>
        </div>

        {/* Add Form */}
        <div className="absolute top-[70px] left-0 right-0 bottom-0 px-4 overflow-y-auto">
          <div className="space-y-6">
            <Card className="bg-white border border-gray-200 shadow-sm">
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Total Amount ($)</label>
                    <Input
                      type="number"
                      placeholder="45.80"
                      value={formData.amount}
                      onChange={(e) => handleInputChange("amount", e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Liters</label>
                    <Input
                      type="number"
                      placeholder="31.6"
                      value={formData.liters}
                      onChange={(e) => handleInputChange("liters", e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Price per Liter ($)</label>
                  <Input
                    type="number"
                    placeholder="1.45"
                    value={formData.pricePerLiter}
                    onChange={(e) => handleInputChange("pricePerLiter", e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Gas Station</label>
                  <Input
                    type="text"
                    placeholder="Shell Station"
                    value={formData.station}
                    onChange={(e) => handleInputChange("station", e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Odometer (km)</label>
                    <Input
                      type="number"
                      placeholder="15420"
                      value={formData.odometer}
                      onChange={(e) => handleInputChange("odometer", e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Date</label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => handleInputChange("date", e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Button
              onClick={handleAddFillUp}
              className="w-full py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white font-medium"
            >
              Save Fill-Up
            </Button>
          </div>
        </div>
      </div>
    );
  }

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
          <h1 className="text-lg font-semibold text-gray-900">Fuel Tracking</h1>
          <button
            onClick={() => setShowAddForm(true)}
            className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center"
          >
            <PlusIcon className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="absolute top-[70px] left-0 right-0 bottom-0">
        <Tabs defaultValue="history" className="h-full">
          <TabsList className="grid w-full grid-cols-2 mx-4 mb-4">
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="stats">Statistics</TabsTrigger>
          </TabsList>

          <TabsContent value="history" className="px-4 h-full overflow-y-auto">
            <div className="space-y-3">
              {fuelHistory.map((entry) => (
                <Card key={entry.id} className="bg-white border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900">{entry.station}</h3>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <CalendarIcon className="w-4 h-4" />
                          {new Date(entry.date).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-gray-900">${entry.amount.toFixed(2)}</div>
                        <div className="text-sm text-gray-500">{entry.liters}L</div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-gray-500">Price/L</div>
                        <div className="font-medium">${entry.pricePerLiter.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Odometer</div>
                        <div className="font-medium">{entry.odometer.toLocaleString()} km</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Efficiency</div>
                        <div className="font-medium">{entry.efficiency} L/100km</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="stats" className="px-4 h-full overflow-y-auto">
            <div className="space-y-6">
              {/* Monthly Summary */}
              <Card className="bg-white border-0 shadow-sm">
                <CardHeader className="pb-3">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <TrendingUpIcon className="w-5 h-5" />
                    Monthly Summary
                  </h3>
                </CardHeader>
                <CardContent className="space-y-4">
                  {monthlyStats.map((stat, index) => (
                    <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                      <div>
                        <div className="font-medium text-gray-900">{stat.month} 2024</div>
                        <div className="text-sm text-gray-500">{stat.liters}L • {stat.efficiency} L/100km</div>
                      </div>
                      <div className="text-lg font-bold text-gray-900">${stat.amount.toFixed(2)}</div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Quick Stats */}
              <div className="grid grid-cols-2 gap-3">
                <Card className="bg-white border-0 shadow-sm">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl mb-2">⛽</div>
                    <div className="text-lg font-bold text-gray-900">47</div>
                    <div className="text-sm text-gray-500">Total Fill-ups</div>
                  </CardContent>
                </Card>
                
                <Card className="bg-white border-0 shadow-sm">
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl mb-2">📈</div>
                    <div className="text-lg font-bold text-gray-900">8.2</div>
                    <div className="text-sm text-gray-500">Avg L/100km</div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};