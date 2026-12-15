import { createContext, useContext } from 'react'
import { EN_CONTENT } from './enContent'
import { EN_CORE } from './enCore'
import { ID_CONTENT } from './idContent'
import { ID_CORE } from './idCore'
import type { Locale, LocalePreference, Messages } from './types'

const DICTIONARIES: Record<Locale, Messages> = {
  en: { ...EN_CORE, ...EN_CONTENT },
  id: { ...ID_CORE, ...ID_CONTENT },
}

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale]
}

export type I18nState = {
  locale: Locale
  preference: LocalePreference
  t: Messages
  setPreference: (pref: LocalePreference) => void
}

export const I18nContext = createContext<I18nState>({
  locale: 'en',
  preference: 'system',
  t: DICTIONARIES.en,
  setPreference: () => undefined,
})

export function useI18n(): I18nState {
  return useContext(I18nContext)
}
