import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "lucide-react";

interface Review {
  id: string;
  userName: string;
  rating: number;
  timeAgo: string;
  comment: string;
}

export const FuelFriendProfile = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const reviews: Review[] = [
    {
      id: "1",
      userName: "Saeed",
      rating: 5,
      timeAgo: "2 months ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus."
    },
    {
      id: "2", 
      userName: "Saeed",
      rating: 5,
      timeAgo: "2 months ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus."
    }
  ];

  const handleBack = () => {
    setLocation("/station-details");
  };

  const handleSelectFuelFriend = () => {
    setLocation("/checkout");
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <span key={i} className={`text-sm ${i < rating ? "text-yellow-400" : "text-gray-300"}`}>
        ⭐
      </span>
    ));
  };

  const renderRatingBar = (stars: number, percentage: number) => (
    <div className="flex items-center mb-1">
      <span className="text-xs text-gray-600 w-2 mr-2">{stars}</span>
      <div className="flex-1 bg-gray-200 rounded-full h-1.5 mr-2">
        <div 
          className="bg-yellow-400 h-1.5 rounded-full" 
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
      <span className="text-xs text-gray-600 w-8">{percentage}%</span>
    </div>
  );

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center p-4 bg-white">
        <button onClick={handleBack} className="mr-4">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Fuel friend</h1>
      </div>

      {/* Profile Section */}
      <div className="px-4 mb-6">
        <div className="flex items-center mb-4">
          <div className="w-16 h-16 bg-orange-400 rounded-full flex items-center justify-center mr-4">
            <span className="text-2xl">👨🏻</span>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Shah Hussain</h2>
            <div className="flex items-center text-gray-600 mb-1">
              <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
              <span className="text-sm">$ 5.00 • 0.4 miles</span>
            </div>
            <div className="flex items-center">
              <span className="text-yellow-500 text-sm mr-1">⭐</span>
              <span className="text-sm text-gray-700">4.8 (46 reviews)</span>
            </div>
          </div>
        </div>

        {/* About */}
        <div className="mb-6">
          <h3 className="text-base font-semibold text-gray-900 mb-2">About</h3>
          <p className="text-gray-600 text-sm leading-relaxed">
            Welcome! I'm here to provide convenient and efficient fuel delivery service designed to deliver convenience and efficiency to customers. Whether you're stranded on the road or simply looking to avoid the hassle of gas stations, I'm here to ensure that you get quality fuel delivered right to your location.
          </p>
        </div>

        {/* Rating and Reviews */}
        <div className="mb-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Rating and Reviews</h3>
          
          <div className="flex items-start mb-4">
            <div className="mr-6">
              <div className="text-3xl font-bold text-gray-900">4.8</div>
              <div className="flex items-center mb-1">
                {renderStars(5)}
              </div>
              <div className="text-xs text-gray-500">46 reviews</div>
            </div>
            
            <div className="flex-1">
              {renderRatingBar(5, 95)}
              {renderRatingBar(4, 3)}
              {renderRatingBar(3, 1)}
              {renderRatingBar(2, 0)}
              {renderRatingBar(1, 0)}
            </div>
          </div>
        </div>

        {/* Reviews List */}
        <div className="mb-6">
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="border-b border-gray-100 pb-4">
                <div className="flex items-start">
                  <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center mr-3">
                    <span className="text-lg">👨🏽</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 mb-1">{review.userName}</h4>
                    <div className="flex items-center mb-2">
                      <div className="flex mr-2">
                        {renderStars(review.rating)}
                      </div>
                      <span className="text-xs text-gray-500">{review.timeAgo}</span>
                    </div>
                    <p className="text-gray-700 text-sm leading-relaxed">{review.comment}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Select Fuel Friend Button */}
        <Button
          onClick={handleSelectFuelFriend}
          className="w-full bg-green-500 hover:bg-green-600 text-white py-3 rounded-2xl text-base font-semibold"
        >
          Select Fuel Friend
        </Button>

        {/* Bottom Navigation Indicator */}
        <div className="w-32 h-1 bg-black rounded-full mx-auto mt-8 mb-4"></div>
      </div>
    </div>
  );
};