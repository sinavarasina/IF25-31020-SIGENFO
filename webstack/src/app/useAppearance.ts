import { useCallback, useEffect, useState } from 'react'
import {
  DEFAULT_APPEARANCE,
  discColorToken,
  distinctColorFor,
  sanitizeAppearance,
} from '@/theme/appearance'
import type { Appearance } from '@/theme/appearance'
import {
  applyColorScheme,
  readStoredScheme,
  resolveScheme,
  subscribeSchemeStorage,
  syncThemeColorMeta,
  toggleStoredScheme,
} from '@/theme/colorScheme'
import type { ColorSchemeOverride, ResolvedScheme } from '@/theme/colorScheme'

const APPEARANCE_KEY = 'sigenfo-appearance'

function readAppearance(): Appearance {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY)
    if (!raw) return DEFAULT_APPEARANCE
    return sanitizeAppearance(JSON.parse(raw) as Partial<Appearance>)
  } catch {
    return DEFAULT_APPEARANCE
  }
}

export type AppearanceState = {
  appearance: Appearance
  resolvedScheme: ResolvedScheme
  toggleScheme: () => void
  updateAppearance: (patch: Partial<Appearance>) => void
  resetAppearance: () => void
}

export function useAppearance(): AppearanceState {
  const [appearance, setAppearance] = useState<Appearance>(readAppearance)
  const [schemeOverride, setSchemeOverride] =
    useState<ColorSchemeOverride>(readStoredScheme)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.palette = appearance.palette
    root.style.setProperty('--p1-color', discColorToken(appearance.p1Color))
    root.style.setProperty('--p2-color', discColorToken(appearance.p2Color))
    syncThemeColorMeta()
    try {
      localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance))
    } catch {
      // abaikan bila localStorage diblokir.
    }
  }, [appearance])

  useEffect(() => {
    applyColorScheme(schemeOverride)
    return subscribeSchemeStorage(setSchemeOverride)
  }, [schemeOverride])

  const toggleScheme = useCallback(() => {
    setSchemeOverride((current) => toggleStoredScheme(current))
  }, [])

  const updateAppearance = useCallback((patch: Partial<Appearance>) => {
    setAppearance((previous) => {
      const next = { ...previous, ...patch }
      if (next.p1Color !== next.p2Color) return next
      if (patch.p1Color && !patch.p2Color) return previous
      if (patch.p2Color && !patch.p1Color) return previous
      return { ...next, p2Color: distinctColorFor(next.p1Color) }
    })
  }, [])

  const resetAppearance = useCallback(() => {
    setAppearance(DEFAULT_APPEARANCE)
  }, [])

  return {
    appearance,
    resolvedScheme: resolveScheme(schemeOverride),
    toggleScheme,
    updateAppearance,
    resetAppearance,
  }
}
