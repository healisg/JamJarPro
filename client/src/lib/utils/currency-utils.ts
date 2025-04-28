/**
 * Format a number as currency
 * @param amount - The amount to format
 * @param currency - The currency code (default: GBP)
 * @param locale - The locale (default: en-GB)
 * @returns Formatted currency string
 */
export function formatCurrency(
  amount: number, 
  currency: string = 'GBP', 
  locale: string = 'en-GB'
): string {
  // Handle NaN, null, or undefined
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '£0.00';
  }
  
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

/**
 * Parse a currency string into a number
 * @param currencyString - The currency string to parse
 * @returns Parsed number
 */
export function parseCurrencyString(currencyString: string): number {
  if (!currencyString) return 0;
  
  // Remove currency symbols, commas, and any non-numeric characters except decimal point
  const numericString = currencyString.replace(/[^0-9.-]/g, '');
  return parseFloat(numericString) || 0;
}

/**
 * Calculate total from an array of numbers
 * @param amounts - Array of numbers to sum
 * @returns Total sum
 */
export function calculateTotal(amounts: number[]): number {
  if (!amounts || !amounts.length) return 0;
  
  return amounts.reduce((sum, amount) => sum + (amount || 0), 0);
}

/**
 * Calculate percentage of a total
 * @param amount - The amount
 * @param total - The total
 * @returns Percentage as a number (0-100)
 */
export function calculatePercentage(amount: number, total: number): number {
  if (!total) return 0;
  return (amount / total) * 100;
}

/**
 * Format a percentage
 * @param percentage - The percentage value
 * @param fractionDigits - Number of decimal places (default: 1)
 * @returns Formatted percentage string
 */
export function formatPercentage(
  percentage: number,
  fractionDigits: number = 1
): string {
  return `${percentage.toFixed(fractionDigits)}%`;
}
