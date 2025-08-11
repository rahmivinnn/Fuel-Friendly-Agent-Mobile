// Currency utility functions for worldwide support
export const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = {
    'USD': '$', 'EUR': '€', 'GBP': '£', 'JPY': '¥', 'CNY': '¥',
    'INR': '₹', 'IDR': 'Rp', 'KRW': '₩', 'AUD': 'A$', 'CAD': 'C$',
    'CHF': 'Fr', 'SEK': 'kr', 'NOK': 'kr', 'DKK': 'kr', 'PLN': 'zł',
    'CZK': 'Kč', 'HUF': 'Ft', 'RUB': '₽', 'BRL': 'R$', 'MXN': '$',
    'AED': 'د.إ', 'SAR': '﷼', 'TRY': '₺', 'THB': '฿', 'VND': '₫',
    'MYR': 'RM', 'SGD': 'S$', 'PHP': '₱', 'ZAR': 'R', 'NGN': '₦',
    'EGP': 'E£', 'ILS': '₪', 'QAR': 'ر.ق', 'KWD': 'د.ك', 'BHD': '.د.ب',
    'OMR': 'ر.ع.', 'JOD': 'د.ا', 'LBP': 'ل.ل',
  };
  return symbols[currency] || currency;
};

export const formatPrice = (amount: number, currency: string): string => {
  const symbol = getCurrencySymbol(currency);
  const decimals = ['JPY', 'KRW', 'VND', 'IDR'].includes(currency) ? 0 : 2;
  return `${symbol}${amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
};

export const getCurrencyName = (currency: string): string => {
  const names: Record<string, string> = {
    'USD': 'US Dollar',
    'EUR': 'Euro',
    'GBP': 'British Pound',
    'JPY': 'Japanese Yen',
    'CNY': 'Chinese Yuan',
    'INR': 'Indian Rupee',
    'IDR': 'Indonesian Rupiah',
    'KRW': 'South Korean Won',
    'AUD': 'Australian Dollar',
    'CAD': 'Canadian Dollar',
    'AED': 'UAE Dirham',
    'THB': 'Thai Baht',
    'SGD': 'Singapore Dollar',
    'BRL': 'Brazilian Real',
  };
  return names[currency] || currency;
};