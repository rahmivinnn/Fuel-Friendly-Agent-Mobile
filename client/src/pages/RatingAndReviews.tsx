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

interface RatingBreakdown {
  stars: number;
  percentage: number;
}

export const RatingAndReviews = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const ratingBreakdown: RatingBreakdown[] = [
    { stars: 5, percentage: 95 },
    { stars: 4, percentage: 3 },
    { stars: 3, percentage: 1 },
    { stars: 2, percentage: 0 },
    { stars: 1, percentage: 0 }
  ];

  const reviews: Review[] = [
    {
      id: "1",
      userName: "Saeed",
      rating: 5,
      timeAgo: "2 months ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus.",
      avatar: "👨🏻"
    },
    {
      id: "2", 
      userName: "Saeed",
      rating: 5,
      timeAgo: "2 months ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus.",
      avatar: "👨🏽"
    },
    {
      id: "3",
      userName: "Saeed", 
      rating: 5,
      timeAgo: "2 months ago",
      comment: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Fusce euismod, nunc vel tristique feugiat, libero justo vehicula purus.",
      avatar: "👨🏻"
    }
  ];

  const handleBack = () => {
    setLocation("/station-details");
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <span key={i} className={`text-sm ${i < rating ? "text-yellow-400" : "text-gray-300"}`}>
        ⭐
      </span>
    ));
  };

  return (
    <div className="relative w-full min-h-screen bg-white">
      {/* Header */}
      <div className="flex items-center justify-center p-4 bg-white relative">
        <button onClick={handleBack} className="absolute left-4">
          <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
        </button>
        <div className="text-center">
          <h1 className="text-lg font-semibold text-gray-900">Rating and Reviews</h1>
          <h2 className="text-base text-gray-600">Fuel friend</h2>
        </div>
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

      {/* About Section */}
      <div className="px-4 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">About</h3>
        <p className="text-gray-600 text-sm leading-relaxed">
          Fuel Friend is a reliable on-demand fuel delivery service designed to provide convenience and efficiency to customers. Whether you're stranded on the road or simply looking to avoid the hassle of gas stations, our trusted Fuel Friends ensure that you get quality fuel delivered right to your location.
        </p>
      </div>

      {/* Rating Breakdown */}
      <div className="px-4 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Rating and Reviews</h3>
        
        {/* Overall Rating */}
        <div className="flex items-center mb-6">
          <div className="mr-6">
            <div className="text-4xl font-bold text-gray-900">5.0</div>
            <div className="flex items-center mb-1">
              {renderStars(5)}
            </div>
            <div className="text-sm text-gray-500">100 All ratings</div>
          </div>
          
          {/* Rating Bars */}
          <div className="flex-1 space-y-2">
            {ratingBreakdown.map(({ stars, percentage }) => (
              <div key={stars} className="flex items-center">
                <span className="text-sm text-gray-600 w-2 mr-2">{stars}</span>
                <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                  <div 
                    className="bg-yellow-400 h-2 rounded-full" 
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
                <span className="text-sm text-gray-600 w-8">{percentage}%</span>
              </div>
            ))}
          </div>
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