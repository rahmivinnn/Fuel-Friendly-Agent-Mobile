export const formatPrice = (amount: number, currency: string): string => {
  const formatters: Record<string, Intl.NumberFormat> = {
    USD: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }),
    EUR: new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }),
    GBP: new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }),
    JPY: new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }),
    IDR: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }),
    AED: new Intl.NumberFormat('ar-AE', { style: 'currency', currency: 'AED' }),
  };

  const formatter = formatters[currency] || formatters.USD;
  return formatter.format(amount);
};