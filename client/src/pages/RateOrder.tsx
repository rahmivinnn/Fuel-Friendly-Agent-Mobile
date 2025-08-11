import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeftIcon, StarIcon, CheckCircleIcon } from "lucide-react";

interface Order {
  id: string;
  stationName: string;
  fuelType: string;
  quantity: number;
  totalPrice: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'in_progress' | 'delivered' | 'completed';
  createdAt: Date;
  deliveryAddress: string;
}

export const RateOrder = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/rate-order/:orderId");
  const [order, setOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState<number>(0);
  const [review, setReview] = useState<string>("");
  const [submitted, setSubmitted] = useState<boolean>(false);

  useEffect(() => {
    if (params?.orderId) {
      // Load order from localStorage (in real app, would be from API)
      const savedOrders = localStorage.getItem('fuelFriendOrders');
      if (savedOrders) {
        const orders = JSON.parse(savedOrders).map((o: any) => ({
          ...o,
          createdAt: new Date(o.createdAt)
        }));
        const foundOrder = orders.find((o: Order) => o.id === params.orderId);
        if (foundOrder) {
          setOrder(foundOrder);
        }
      }
    }
  }, [params?.orderId]);

  const formatPrice = (price: number, currency: string): string => {
    const symbols: Record<string, string> = {
      'USD': '$', 'EUR': '€', 'GBP': '£', 'JPY': '¥', 'CNY': '¥',
      'IDR': 'Rp', 'SGD': 'S$', 'MYR': 'RM', 'THB': '฿', 'PHP': '₱',
      'INR': '₹', 'AUD': 'A$', 'CAD': 'C$', 'BRL': 'R$', 'MXN': '$',
      'KRW': '₩'
    };
    const symbol = symbols[currency] || '$';
    
    if (currency === 'IDR') {
      return `${symbol}${(price * 15000).toLocaleString()}`;
    } else if (currency === 'JPY' || currency === 'KRW') {
      return `${symbol}${Math.round(price * 100)}`;
    }
    return `${symbol}${price.toFixed(2)}`;
  };

  const [showError, setShowError] = useState(false);

  const handleSubmitRating = () => {
    if (rating === 0) {
      setShowError(true);
      setTimeout(() => setShowError(false), 3000);
      return;
    }
    setShowError(false);

    // Save rating (in real app, would send to API)
    const ratingData = {
      orderId: order?.id,
      rating,
      review,
      submittedAt: new Date().toISOString()
    };
    
    const savedRatings = localStorage.getItem('fuelFriendRatings') || '[]';
    const ratings = JSON.parse(savedRatings);
    ratings.push(ratingData);
    localStorage.setItem('fuelFriendRatings', JSON.stringify(ratings));

    setSubmitted(true);
  };

  if (!order) {
    return (
      <div className="relative w-full min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <StarIcon className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Order Not Found</h3>
          <Button 
            onClick={() => setLocation("/my-orders")}
            className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl"
          >
            ← Back to Orders
          </Button>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="relative w-full min-h-screen bg-gray-50">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-4">
          <div className="flex items-center">
            <button 
              onClick={() => setLocation("/my-orders")}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors mr-3"
            >
              <ArrowLeftIcon className="w-6 h-6 text-gray-600" />
            </button>
            <h1 className="text-xl font-bold text-gray-900">Rating Submitted</h1>
          </div>
        </div>

        <div className="flex items-center justify-center px-4 py-12">
          <div className="text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircleIcon className="w-10 h-10 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Thank You!</h2>
            <p className="text-gray-600 mb-6 max-w-md">
              Your feedback helps us improve FuelFriend and provide better service to all our customers.
            </p>
            <div className="flex space-x-3">
              <Button 
                onClick={() => setLocation("/")}
                className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl"
              >
                🏠 Back to Home
              </Button>
              <Button 
                onClick={() => setLocation("/my-orders")}
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-xl"
              >
                📋 My Orders
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-4">
        <div className="flex items-center">
          <button 
            onClick={() => setLocation("/my-orders")}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors mr-3"
          >
            <ArrowLeftIcon className="w-6 h-6 text-gray-600" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">Rate Your Experience</h1>
        </div>
      </div>

      <div className="px-4 py-6">
        {/* Order Summary */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 mb-6">
          <div className="text-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">{order.stationName}</h2>
            <div className="text-2xl font-bold text-green-600 mb-1">
              {formatPrice(order.totalPrice, order.currency)}
            </div>
            <div className="text-sm text-gray-600">
              {order.fuelType} • {order.quantity} gallons • {order.createdAt.toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Rating Section */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
            How was your fuel delivery experience?
          </h3>
          
          {/* Star Rating */}
          <div className="flex justify-center mb-6">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => setRating(star)}
                className={`mx-1 p-2 rounded-full transition-all ${
                  star <= rating 
                    ? 'text-yellow-400 scale-110' 
                    : 'text-gray-300 hover:text-yellow-300 hover:scale-105'
                }`}
              >
                <StarIcon className="w-8 h-8 fill-current" />
              </button>
            ))}
          </div>

          {/* Rating Labels */}
          <div className="text-center mb-6">
            {rating === 0 && <p className="text-gray-500">Tap a star to rate</p>}
            {rating === 1 && <p className="text-red-500 font-medium">Poor</p>}
            {rating === 2 && <p className="text-orange-500 font-medium">Fair</p>}
            {rating === 3 && <p className="text-yellow-500 font-medium">Good</p>}
            {rating === 4 && <p className="text-green-500 font-medium">Very Good</p>}
            {rating === 5 && <p className="text-green-600 font-medium">Excellent!</p>}
          </div>

          {/* Review Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Share more details (optional)
            </label>
            <textarea
              rows={4}
              placeholder="Tell us about your experience with the delivery service, driver, fuel quality, etc."
              value={review}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setReview(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-xl focus:border-green-500 focus:ring-1 focus:ring-green-500 resize-none"
            />
          </div>
        </div>

        {/* Error Message */}
        {showError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
            <div className="text-red-700 text-sm font-medium">⚠️ Please select a rating before submitting</div>
          </div>
        )}

        {/* Submit Button */}
        <div className="space-y-3">
          <Button 
            onClick={handleSubmitRating}
            disabled={rating === 0}
            className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-xl font-medium"
          >
            ⭐ Submit Rating
          </Button>
          
          <Button 
            onClick={() => setLocation("/my-orders")}
            className="w-full bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-xl"
          >
            Skip for Now
          </Button>
        </div>

        {/* Quick Feedback Buttons */}
        {rating === 0 && (
          <div className="mt-6">
            <p className="text-center text-gray-600 mb-3 text-sm">Quick rating:</p>
            <div className="flex space-x-2">
              <Button 
                onClick={() => setRating(5)}
                className="flex-1 bg-green-100 hover:bg-green-200 text-green-700 py-2 rounded-xl text-sm"
              >
                😍 Amazing
              </Button>
              <Button 
                onClick={() => setRating(4)}
                className="flex-1 bg-blue-100 hover:bg-blue-200 text-blue-700 py-2 rounded-xl text-sm"
              >
                👍 Good
              </Button>
              <Button 
                onClick={() => setRating(3)}
                className="flex-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 py-2 rounded-xl text-sm"
              >
                😐 Okay
              </Button>
              <Button 
                onClick={() => setRating(2)}
                className="flex-1 bg-orange-100 hover:bg-orange-200 text-orange-700 py-2 rounded-xl text-sm"
              >
                😕 Poor
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};