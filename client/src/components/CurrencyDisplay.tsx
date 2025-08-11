// Currency Display Component with Worldwide Support
import { geolocationService } from "@/services/geolocation";

interface CurrencyDisplayProps {
  amount: number;
  currency: string;
  className?: string;
}

export const CurrencyDisplay: React.FC<CurrencyDisplayProps> = ({ 
  amount, 
  currency, 
  className = "" 
}) => {
  const formattedPrice = geolocationService.formatPrice(amount, currency);
  
  return (
    <span className={`font-semibold ${className}`}>
      {formattedPrice}
    </span>
  );
};

interface WorldwidePriceDisplayProps {
  amount: number;
  currency: string;
  size?: 'sm' | 'md' | 'lg';
  showCurrency?: boolean;
}

export const WorldwidePriceDisplay: React.FC<WorldwidePriceDisplayProps> = ({ 
  amount, 
  currency, 
  size = 'md',
  showCurrency = true 
}) => {
  const formattedPrice = geolocationService.formatPrice(amount, currency);
  
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg'
  };
  
  return (
    <div className={`flex items-center gap-1 ${sizeClasses[size]}`}>
      <span className="font-bold text-green-600">
        {formattedPrice}
      </span>
      {showCurrency && currency !== 'IDR' && (
        <span className="text-xs text-gray-500 uppercase">
          {currency}
        </span>
      )}
    </div>
  );
};