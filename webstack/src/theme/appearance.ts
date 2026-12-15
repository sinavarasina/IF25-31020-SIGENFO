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
