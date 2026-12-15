export type ColorSchemeOverride = 'light' | 'dark' | null
export type ResolvedScheme = 'light' | 'dark'

const SCHEME_KEY = 'sigenfo-color-scheme'

export function readStoredScheme(): ColorSchemeOverride {
  try {
    const value = localStorage.getItem(SCHEME_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

export function systemScheme(): ResolvedScheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark'
  return window.matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark'
}

export function resolveScheme(override: ColorSchemeOverride): ResolvedScheme {
  return override ?? systemScheme()
}

export function syncThemeColorMeta(): void {
  const bg = getComputedStyle(document.documentElement)
    .getPropertyValue('--bg')
    .trim()
  if (!bg) return
  document
    .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
    .forEach((meta) => {
      meta.content = bg
    })
}

export function applyColorScheme(override: ColorSchemeOverride): void {
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  )
  const content = override ?? 'light dark'
  if (meta) meta.content = content
  document.documentElement.dataset.scheme = resolveScheme(override)
  syncThemeColorMeta()
}

export function toggleStoredScheme(
  current: ColorSchemeOverride,
): ColorSchemeOverride {
  const rendered = resolveScheme(current)
  const target: ResolvedScheme = rendered === 'dark' ? 'light' : 'dark'
  const next: ColorSchemeOverride = target === systemScheme() ? null : target
  try {
    if (next === null) localStorage.removeItem(SCHEME_KEY)
    else localStorage.setItem(SCHEME_KEY, next)
  } catch {
    // localStorage bisa diblokir; override tetap diterapkan di sesi ini.
  }
  applyColorScheme(next)
  return next
}

export function subscribeSchemeStorage(
  onChange: (next: ColorSchemeOverride) => void,
): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SCHEME_KEY) return
    const next = readStoredScheme()
    applyColorScheme(next)
    onChange(next)
  }
  const media = window.matchMedia('(prefers-color-scheme: light)')
  const onMedia = () => {
    const stored = readStoredScheme()
    applyColorScheme(stored)
    onChange(stored)
  }
  window.addEventListener('storage', onStorage)
  media.addEventListener('change', onMedia)
  return () => {
    window.removeEventListener('storage', onStorage)
    media.removeEventListener('change', onMedia)
  }
}
