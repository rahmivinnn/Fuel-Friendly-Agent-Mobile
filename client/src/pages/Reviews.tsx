import { useLocation } from "wouter";
import { ChevronLeftIcon } from "lucide-react";

interface Review {
  id: string;
  userName: string;
  rating: number;
  timeAgo: string;
  comment: string;
  avatar: string;
}

export const Reviews = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const reviews: Review[] = [
    {
      id: "1",
      userName: "Shah Hussain",
      rating: 5,
      timeAgo: "2 days ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus.",
      avatar: "👨🏻"
    },
    {
      id: "2", 
      userName: "Shah Hussain",
      rating: 5,
      timeAgo: "2 days ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus.",
      avatar: "👨🏽"
    },
    {
      id: "3",
      userName: "Shah Hussain", 
      rating: 5,
      timeAgo: "2 days ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus.",
      avatar: "👨🏻"
    },
    {
      id: "4",
      userName: "Shah Hussain",
      rating: 5, 
      timeAgo: "2 days ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus.",
      avatar: "👨🏽"
    }
  ];

  const handleBack = () => {
    setLocation("/station-details");
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <span key={i} className={`text-lg ${i < rating ? "text-yellow-400" : "text-gray-300"}`}>
        ⭐
      </span>
    ));
  };

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center p-4 bg-white">
        <button onClick={handleBack} className="mr-4">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-lg font-semibold text-gray-900">Reviews</h1>
      </div>

      {/* Station Image */}
      <div className="relative mx-4 mb-6">
        <div className="w-full h-48 bg-gradient-to-br from-orange-300 via-pink-300 to-purple-400 rounded-2xl relative overflow-hidden">
          {/* Simulated gas station image with sunset background */}
          <div className="absolute inset-0 bg-gradient-to-t from-orange-400 to-purple-300"></div>
          <div className="absolute bottom-0 left-0 right-0 h-20 bg-gray-800 opacity-80"></div>
          <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-4">
            {[1,2,3,4,5].map(i => (
              <div key={i} className="w-8 h-6 bg-white rounded-t-full opacity-90"></div>
            ))}
          </div>
        </div>
        
        {/* Logo overlay */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center border-4 border-white">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <span className="text-orange-500 font-bold text-xs">⛽</span>
            </div>
          </div>
        </div>
      </div>

      {/* Station Info */}
      <div className="px-4 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-1">Petro Tennessee</h2>
        <div className="flex items-center text-gray-600 mb-4">
          <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
          <span className="text-sm">Abcd Tennessee</span>
        </div>
      </div>

      {/* Reviews List */}
      <div className="px-4 mb-6">
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="border-b border-gray-100 pb-4">
              <div className="flex items-start mb-3">
                <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center mr-3 text-lg">
                  {review.avatar}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-1">{review.userName}</h3>
                  <div className="flex items-center mb-2">
                    <div className="flex mr-2">
                      {renderStars(review.rating)}
                    </div>
                    <span className="text-sm text-gray-500">{review.timeAgo}</span>
                  </div>
                  <p className="text-gray-700 text-sm leading-relaxed">{review.comment}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Read More */}
        <button className="text-green-600 text-sm font-medium mt-4">
          Read More
        </button>
      </div>

      {/* Bottom Navigation Indicator */}
      <div className="w-32 h-1 bg-black rounded-full mx-auto mb-4"></div>
    </div>
  );
};