export const currencies = ['USD', 'INR', 'EUR', 'GBP'] as const
export type Currency = typeof currencies[number]
export const symbols: Record<Currency, string> = { USD: '$', INR: '₹', EUR: '€', GBP: '£' }

export const languages = { en: 'English', ta: 'தமிழ்', hi: 'हिन्दी' }
export type Language = keyof typeof languages
export const locales = ['en-US', 'en-GB', 'en-IN', 'ta-IN', 'hi-IN', 'de-DE'] as const
export type Locale = typeof locales[number]

export function moneyFormatter(locale: Locale, currency: Currency) {
  const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency })
  return (value: number) => formatter.format(Number.isFinite(value) ? value : 0)
}

export function preferences(raw: string | null): { language: Language; locale: Locale } {
  try {
    const value = JSON.parse(raw ?? '{}')
    const language = value.language === 'ta' || value.language === 'hi' ? value.language : 'en'
    return { language, locale: locales.includes(value.locale) ? value.locale : 'en-US' }
  } catch {
    return { language: 'en', locale: 'en-US' }
  }
}
