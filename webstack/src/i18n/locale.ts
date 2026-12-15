import type { Locale, LocalePreference } from './types'

export const LOCALE_KEY = 'sigenfo-locale'

function matchLocale(tag: string): Locale | null {
  const base = tag.trim().toLowerCase().split('-')[0]
  if (base === 'id' || base === 'in') return 'id'
  if (base === 'en') return 'en'
  return null
}

export function detectSystemLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en'
  const tags =
    navigator.languages && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language]
  for (const tag of tags) {
    const matched = matchLocale(tag)
    if (matched) return matched
  }
  return 'en'
}

export function readStoredLocale(): LocalePreference {
  try {
    const raw = localStorage.getItem(LOCALE_KEY)
    if (raw === 'id' || raw === 'en') return raw
    return 'system'
  } catch {
    return 'system'
  }
}

export function writeStoredLocale(pref: LocalePreference): void {
  try {
    if (pref === 'system') localStorage.removeItem(LOCALE_KEY)
    else localStorage.setItem(LOCALE_KEY, pref)
  } catch {
    // ignore blocked storage
  }
}

export function resolveLocale(pref: LocalePreference): Locale {
  return pref === 'system' ? detectSystemLocale() : pref
}

export function applyDocumentLocale(
  locale: Locale,
  title: string,
  description: string,
): void {
  document.documentElement.lang = locale
  document.title = title
  const desc = document.querySelector<HTMLMetaElement>(
    'meta[name="description"]',
  )
  if (desc) desc.content = description
  const ogLocale = document.querySelector<HTMLMetaElement>(
    'meta[property="og:locale"]',
  )
  if (ogLocale) ogLocale.content = locale === 'id' ? 'id_ID' : 'en_US'
}
