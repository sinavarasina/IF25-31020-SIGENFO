import { useCallback, useEffect, useMemo, useState } from 'react'
import { getMessages } from '@/i18n/context'
import type { I18nState } from '@/i18n/context'
import {
  LOCALE_KEY,
  applyDocumentLocale,
  readStoredLocale,
  resolveLocale,
  writeStoredLocale,
} from '@/i18n/locale'
import type { Locale, LocalePreference } from '@/i18n/types'

export function useLocale(): I18nState {
  const [preference, setPrefState] =
    useState<LocalePreference>(readStoredLocale)
  const [locale, setLocale] = useState<Locale>(() => resolveLocale(preference))

  useEffect(() => {
    const sync = () => setLocale(resolveLocale(preference))
    sync()
    window.addEventListener('languagechange', sync)
    return () => window.removeEventListener('languagechange', sync)
  }, [preference])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== LOCALE_KEY) return
      setPrefState(readStoredLocale())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const t = useMemo(() => getMessages(locale), [locale])

  useEffect(() => {
    applyDocumentLocale(locale, t.app.title, t.app.description)
  }, [locale, t.app.title, t.app.description])

  const setPreference = useCallback((next: LocalePreference) => {
    writeStoredLocale(next)
    setPrefState(next)
  }, [])

  return { locale, preference, t, setPreference }
}
