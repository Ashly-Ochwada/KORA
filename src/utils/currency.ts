import { CURRENCY_RATES } from '../data/catalog';
import { CurrencyCode } from '../types/marketplace';

export function formatPrice(amountKes: number, currency: CurrencyCode): string {
  const { rateFromKes, symbol } = CURRENCY_RATES[currency];
  const converted = amountKes * rateFromKes;

  if (currency === CurrencyCode.KES) {
    return `KES ${Math.round(converted).toLocaleString('en-US')}`;
  }

  return `${symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: converted < 100 ? 2 : 0,
    maximumFractionDigits: converted < 100 ? 2 : 0,
  })}`;
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
