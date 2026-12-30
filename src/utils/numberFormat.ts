import i18n from '../plugins/i18n';
import { Currency } from '../types/Collection';

/** The app's languages as number locales: Portuguese is Brazil's, with the comma for decimals. */
const NUMBER_LOCALES: Record<string, string> = { en: 'en-US', es: 'es-ES', pt: 'pt-BR' };

const numberLocale = (): string => NUMBER_LOCALES[i18n.language?.slice(0, 2) ?? 'en'] ?? 'en-US';

/** A figure in the reader's language: "1.5" in English, "1,5" in Portuguese and Spanish. */
export function formatNumber(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat(numberLocale(), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  }).format(value);
}

/** A day in the app's language, not the browser's: "3 de dez. de 2026". */
export const formatDay = (iso: string): string =>
  new Intl.DateTimeFormat(numberLocale(), { dateStyle: 'medium' }).format(new Date(iso));

/** The same with the time, for what is saved several times a day. */
export const formatMoment = (iso: string): string =>
  new Intl.DateTimeFormat(numberLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/**
 * A price in dollars or euros, written the reader's way: "$13.54", "$ 13,54", "13,54 €". The
 * narrow symbol keeps it short beside a card ("US$" would not fit a caption).
 */
export function formatPrice(value: number, currency: Currency): string {
  return new Intl.NumberFormat(numberLocale(), {
    style: 'currency',
    currency: currency === 'eur' ? 'EUR' : 'USD',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}
