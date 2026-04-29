/**
 * Format a Brazilian phone number as a wa.me link.
 * Strips all non-digits, adds country code 55 if missing.
 * Returns null if phone is empty or invalid.
 *
 * Examples:
 *   "(11) 2157-6765"   → "https://wa.me/551121576765"
 *   "(68) 99700-5556"  → "https://wa.me/556899700555"
 *   "+55 11 2157-6765" → "https://wa.me/551121576765"
 */
export function phoneToWhatsApp(phone) {
  if (!phone || phone === '—') return null
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 8) return null
  const withCode = digits.startsWith('55') && digits.length >= 12
    ? digits
    : '55' + digits
  return `https://wa.me/${withCode}`
}

/**
 * Format phone for display — keeps original format.
 * Returns '—' if empty.
 */
export function formatPhone(phone) {
  if (!phone || phone === '') return '—'
  return phone
}

const LOCALES = { 'pt-BR': 'pt-BR', en: 'en-US', de: 'de-DE' };
const CURRENCIES = { 'pt-BR': 'BRL', en: 'USD', de: 'EUR' };

export function formatCurrency(value, lang = 'pt-BR') {
  const locale = LOCALES[lang] ?? 'pt-BR';
  const currency = CURRENCIES[lang] ?? 'BRL';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(value);
}

export function formatDate(date, lang = 'pt-BR') {
  const locale = LOCALES[lang] ?? 'pt-BR';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatNumber(value, lang = 'pt-BR') {
  const locale = LOCALES[lang] ?? 'pt-BR';
  return new Intl.NumberFormat(locale).format(value);
}
