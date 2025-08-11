import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon, PlusIcon, TrashIcon, EditIcon } from "lucide-react";

interface Card {
  id: string;
  cardNumber: string;
  cardHolder: string;
  expiryDate: string;
  cardType: string;
  isDefault: boolean;
}

export const ManageCards = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [cards] = useState<Card[]>([
    {
      id: "1",
      cardNumber: "1234 5678 9012 3456",
      cardHolder: "Shah Hussain",
      expiryDate: "12/26",
      cardType: "Mastercard",
      isDefault: true
    },
    {
      id: "2",
      cardNumber: "9876 5432 1098 7654",
      cardHolder: "Shah Hussain",
      expiryDate: "08/25",
      cardType: "Visa",
      isDefault: false
    }
  ]);

  const handleBack = () => {
    setLocation("/settings");
  };

  const handleAddCard = () => {
    setLocation("/new-card");
  };

  const handleDeleteCard = (cardId: string) => {
    // TODO: Implement card deletion
    console.log("Delete card:", cardId);
  };

  const getCardColor = (cardType: string) => {
    switch (cardType.toLowerCase()) {
      case 'mastercard':
        return 'from-blue-600 to-blue-800';
      case 'visa':
        return 'from-purple-600 to-purple-800';
      default:
        return 'from-gray-600 to-gray-800';
    }
  };

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white">
        <div className="flex items-center">
          <button onClick={handleBack} className="mr-4">
            <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-lg font-semibold text-gray-900">Manage Cards</h1>
        </div>
        <button onClick={handleAddCard} className="p-2">
          <PlusIcon className="w-6 h-6 text-green-600" />
        </button>
      </div>

      <div className="px-4 pb-24">
        {/* Cards List */}
        <div className="space-y-4">
          {cards.map((card) => (
            <div key={card.id} className="relative">
              {/* Card */}
              <div className={`bg-gradient-to-r ${getCardColor(card.cardType)} rounded-2xl p-6 text-white relative overflow-hidden`}>
                {/* Card Type Logo */}
                <div className="absolute top-4 right-4">
                  <div className="flex">
                    <div className="w-8 h-8 bg-red-500 rounded-full opacity-80"></div>
                    <div className="w-8 h-8 bg-orange-400 rounded-full -ml-4 opacity-80"></div>
                  </div>
                </div>
                
                {/* Default Badge */}
                {card.isDefault && (
                  <div className="absolute top-4 left-4 bg-green-500 px-2 py-1 rounded text-xs font-medium">
                    Default
                  </div>
                )}
                
                {/* Card Number */}
                <div className="mt-8 mb-6">
                  <div className="text-2xl font-mono tracking-wider">
                    {card.cardNumber}
                  </div>
                </div>
                
                {/* Card Details */}
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-xs opacity-80 mb-1">Card Holder</div>
                    <div className="text-sm font-medium">{card.cardHolder}</div>
                  </div>
                  <div>
                    <div className="text-xs opacity-80 mb-1">Expiry Date</div>
                    <div className="text-sm font-medium">{card.expiryDate}</div>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="flex justify-end space-x-2 mt-3">
                <button className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <EditIcon className="w-5 h-5 text-gray-600" />
                </button>
                <button 
                  onClick={() => handleDeleteCard(card.id)}
                  className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center"
                >
                  <TrashIcon className="w-5 h-5 text-red-600" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add New Card Button */}
        <div className="mt-8">
          <Button
            onClick={handleAddCard}
            variant="outline"
            className="w-full border-2 border-dashed border-gray-300 text-gray-600 hover:border-green-500 hover:text-green-600 py-8 rounded-2xl text-lg font-semibold"
          >
            <PlusIcon className="w-6 h-6 mr-2" />
            Add New Card
          </Button>
        </div>
      </div>

      {/* Bottom Navigation Indicator */}
      <div className="w-32 h-1 bg-black rounded-full mx-auto mb-4"></div>
    </div>
  );
};