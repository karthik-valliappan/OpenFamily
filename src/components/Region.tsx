import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Languages } from 'lucide-react'
import { formatDate, formatMonth } from '../lib/finance'
import { translator } from '../lib/messages'
import { currencies, languages, locales, moneyFormatter, preferences, symbols, type Currency, type Language, type Locale } from '../lib/regional'

type Settings = ReturnType<typeof preferences>
const key = 'openfamily.region'
const Context = createContext<{ settings: Settings; update: (next: Settings) => void } | null>(null)

export function RegionProvider({ children }: { children: ReactNode }) {
  const [settings, update] = useState(() => {
    try { return preferences(localStorage.getItem(key)) }
    catch { return preferences(null) }
  })
  useEffect(() => {
    document.documentElement.lang = settings.language
    const t = translator(settings.language)
    document.title = `OpenFamily — ${t('Preserve yesterday.')} ${t('Organize today.')} ${t('Write tomorrow.')}`
    try { localStorage.setItem(key, JSON.stringify(settings)) }
    catch { /* Preferences still work in memory when browser storage is unavailable. */ }
  }, [settings])
  return <Context.Provider value={{ settings, update }}>{children}</Context.Provider>
}

export function useRegion(currency: Currency = 'USD') {
  const context = useContext(Context)
  if (!context) throw new Error('RegionProvider missing')
  const { language, locale } = context.settings
  return useMemo(() => ({
    language, locale, t: translator(language),
    formatCurrency: moneyFormatter(locale, currency),
    formatDate: (value: string | null | undefined) => formatDate(value, locale),
    formatMonth: (value: string) => formatMonth(value, locale),
  }), [currency, language, locale])
}

export function RegionPicker({ currency = 'USD' }: { currency?: Currency }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { update } = useContext(Context)!
  const { language, locale, t, formatCurrency } = useRegion(currency)
  return (
    <>
      <button type="button" aria-label={t('Language & region')} title={t('Language & region')}
        onClick={() => dialog.current?.showModal()} className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold text-stone-800">
        <Languages size={16} /><span>{language.toUpperCase()}</span>
      </button>
      <dialog ref={dialog} aria-label={t('Language & region')} className="m-auto w-[92vw] max-w-sm rounded-3xl bg-[#fffbf1] p-6 text-stone-900 shadow-lg backdrop:bg-stone-950/60">
        <h2 className="font-display text-xl font-semibold">{t('Language & region')}</h2>
        <label className="mt-5 block text-sm font-medium">{t('Language')}
          <select className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-3" value={language}
            onChange={e => update({ language: e.target.value as Language, locale })}>
            {Object.entries(languages).map(([id, label]) => <option key={id} lang={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className="mt-4 block text-sm font-medium">{t('Dates & numbers')}
          <select className="mt-1 block w-full rounded-xl border border-stone-300 bg-white p-3" value={locale}
            onChange={e => update({ language, locale: e.target.value as Locale })}>
            {locales.map(id => <option key={id} value={id}>{id} · {formatDate('2026-12-19', id)}</option>)}
          </select>
        </label>
        <p className="mt-3 text-sm tabular-nums">{currency} · {formatCurrency(123456.78)}</p>
        <p className="mt-2 text-xs leading-relaxed text-stone-600">{t('Saved on this device. Some screens are still in English.')}</p>
        <button type="button" onClick={() => dialog.current?.close()} className="mt-5 w-full rounded-xl bg-emerald-900 p-3 font-semibold text-white">{t('Done')}</button>
      </dialog>
    </>
  )
}

export function CurrencyField({ value, onChange }: { value: Currency; onChange: (currency: Currency) => void }) {
  const { t } = useRegion()
  return (
    <label className="block text-xs font-medium text-stone-700">{t('Family currency')}
      <select className="my-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
        value={value} onChange={e => onChange(e.target.value as Currency)}>
        {currencies.map(id => <option key={id} value={id}>{id} ({symbols[id]})</option>)}
      </select>
      <span className="font-normal text-stone-600">{t('All members use this currency. It cannot be changed later.')}</span>
    </label>
  )
}
