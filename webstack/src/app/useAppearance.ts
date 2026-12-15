import { useCallback, useEffect, useState } from 'react'
import {
  DEFAULT_APPEARANCE,
  DISC_COLORS,
  DISC_SKINS,
  PALETTES,
  discColorToken,
} from '@/theme/appearance'
import type {
  Appearance,
  DiscColorId,
  DiscSkinId,
  PaletteId,
} from '@/theme/appearance'
import {
  applyColorScheme,
  readStoredScheme,
  resolveScheme,
  subscribeSchemeStorage,
  toggleStoredScheme,
} from '@/theme/colorScheme'
import type { ColorSchemeOverride, ResolvedScheme } from '@/theme/colorScheme'

const APPEARANCE_KEY = 'sigenfo-appearance'

function readAppearance(): Appearance {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY)
    if (!raw) return DEFAULT_APPEARANCE
    const parsed = JSON.parse(raw) as Partial<Appearance>
    const palette = PALETTES.some((p) => p.id === parsed.palette)
      ? (parsed.palette as PaletteId)
      : DEFAULT_APPEARANCE.palette
    const p1Color = DISC_COLORS.some((c) => c.id === parsed.p1Color)
      ? (parsed.p1Color as DiscColorId)
      : DEFAULT_APPEARANCE.p1Color
    const p2Color = DISC_COLORS.some((c) => c.id === parsed.p2Color)
      ? (parsed.p2Color as DiscColorId)
      : DEFAULT_APPEARANCE.p2Color
    const p1Skin = DISC_SKINS.includes(parsed.p1Skin as DiscSkinId)
      ? (parsed.p1Skin as DiscSkinId)
      : DEFAULT_APPEARANCE.p1Skin
    const p2Skin = DISC_SKINS.includes(parsed.p2Skin as DiscSkinId)
      ? (parsed.p2Skin as DiscSkinId)
      : DEFAULT_APPEARANCE.p2Skin
    const showMoveLog =
      typeof parsed.showMoveLog === 'boolean'
        ? parsed.showMoveLog
        : DEFAULT_APPEARANCE.showMoveLog
    const showScore =
      typeof parsed.showScore === 'boolean'
        ? parsed.showScore
        : DEFAULT_APPEARANCE.showScore
    const showColumnHints =
      typeof parsed.showColumnHints === 'boolean'
        ? parsed.showColumnHints
        : DEFAULT_APPEARANCE.showColumnHints
    return {
      palette,
      p1Color,
      p2Color,
      p1Skin,
      p2Skin,
      showMoveLog,
      showScore,
      showColumnHints,
    }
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
    setAppearance((previous) => ({ ...previous, ...patch }))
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
