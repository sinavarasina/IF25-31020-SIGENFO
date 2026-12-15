export type PaletteId =
  'gruvbox' | 'nord' | 'catppuccin' | 'everforest' | 'solarized'

export type DiscColorId =
  'red' | 'yellow' | 'orange' | 'blue' | 'green' | 'purple' | 'aqua'

export type DiscSkinId =
  'flat' | 'ring' | 'star' | 'diamond' | 'target' | 'bolt'

export type Appearance = {
  palette: PaletteId
  p1Color: DiscColorId
  p2Color: DiscColorId
  p1Skin: DiscSkinId
  p2Skin: DiscSkinId
  showMoveLog: boolean
  showScore: boolean
  showColumnHints: boolean
}

export const DEFAULT_APPEARANCE: Appearance = {
  palette: 'gruvbox',
  p1Color: 'red',
  p2Color: 'yellow',
  p1Skin: 'ring',
  p2Skin: 'ring',
  showMoveLog: false,
  showScore: true,
  showColumnHints: true,
}

export const PALETTES: readonly {
  id: PaletteId
  swatches: readonly [string, string, string]
}[] = [
  { id: 'gruvbox', swatches: ['#282828', '#fb4934', '#fabd2f'] },
  { id: 'nord', swatches: ['#2e3440', '#bf616a', '#ebcb8b'] },
  { id: 'catppuccin', swatches: ['#1e1e2e', '#f38ba8', '#f9e2af'] },
  { id: 'everforest', swatches: ['#2d353b', '#e67e80', '#dbbc7f'] },
  { id: 'solarized', swatches: ['#002b36', '#dc322f', '#b58900'] },
]

export const DISC_COLORS: readonly {
  id: DiscColorId
  token: string
}[] = [
  { id: 'red', token: 'var(--c-red)' },
  { id: 'yellow', token: 'var(--c-yellow)' },
  { id: 'orange', token: 'var(--c-orange)' },
  { id: 'blue', token: 'var(--c-blue)' },
  { id: 'green', token: 'var(--c-green)' },
  { id: 'purple', token: 'var(--c-purple)' },
  { id: 'aqua', token: 'var(--c-aqua)' },
]

export const DISC_SKINS: readonly DiscSkinId[] = [
  'flat',
  'ring',
  'star',
  'diamond',
  'target',
  'bolt',
]

export function discColorToken(id: DiscColorId): string {
  return DISC_COLORS.find((c) => c.id === id)?.token ?? 'var(--c-red)'
}

export function distinctColorFor(taken: DiscColorId): DiscColorId {
  return DISC_COLORS.find((c) => c.id !== taken)?.id ?? 'yellow'
}

export function sanitizeAppearance(raw: Partial<Appearance>): Appearance {
  const palette = PALETTES.some((p) => p.id === raw.palette)
    ? (raw.palette as PaletteId)
    : DEFAULT_APPEARANCE.palette
  const p1Color = DISC_COLORS.some((c) => c.id === raw.p1Color)
    ? (raw.p1Color as DiscColorId)
    : DEFAULT_APPEARANCE.p1Color
  const rawP2 = DISC_COLORS.some((c) => c.id === raw.p2Color)
    ? (raw.p2Color as DiscColorId)
    : DEFAULT_APPEARANCE.p2Color
  const p2Color = rawP2 === p1Color ? distinctColorFor(p1Color) : rawP2
  const p1Skin = DISC_SKINS.includes(raw.p1Skin as DiscSkinId)
    ? (raw.p1Skin as DiscSkinId)
    : DEFAULT_APPEARANCE.p1Skin
  const p2Skin = DISC_SKINS.includes(raw.p2Skin as DiscSkinId)
    ? (raw.p2Skin as DiscSkinId)
    : DEFAULT_APPEARANCE.p2Skin
  const bool = (value: unknown, fallback: boolean) =>
    typeof value === 'boolean' ? value : fallback
  return {
    palette,
    p1Color,
    p2Color,
    p1Skin,
    p2Skin,
    showMoveLog: bool(raw.showMoveLog, DEFAULT_APPEARANCE.showMoveLog),
    showScore: bool(raw.showScore, DEFAULT_APPEARANCE.showScore),
    showColumnHints: bool(
      raw.showColumnHints,
      DEFAULT_APPEARANCE.showColumnHints,
    ),
  }
}
