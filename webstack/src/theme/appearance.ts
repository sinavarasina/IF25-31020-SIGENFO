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
  label: string
  swatches: readonly [string, string, string]
}[] = [
  {
    id: 'gruvbox',
    label: 'Gruvbox',
    swatches: ['#282828', '#fb4934', '#fabd2f'],
  },
  {
    id: 'nord',
    label: 'Nord',
    swatches: ['#2e3440', '#bf616a', '#ebcb8b'],
  },
  {
    id: 'catppuccin',
    label: 'Catppuccin',
    swatches: ['#1e1e2e', '#f38ba8', '#f9e2af'],
  },
  {
    id: 'everforest',
    label: 'Everforest',
    swatches: ['#2d353b', '#e67e80', '#dbbc7f'],
  },
  {
    id: 'solarized',
    label: 'Solarized',
    swatches: ['#002b36', '#dc322f', '#b58900'],
  },
]

export const DISC_COLORS: readonly {
  id: DiscColorId
  label: string
  token: string
}[] = [
  { id: 'red', label: 'Merah', token: 'var(--c-red)' },
  { id: 'yellow', label: 'Kuning', token: 'var(--c-yellow)' },
  { id: 'orange', label: 'Oranye', token: 'var(--c-orange)' },
  { id: 'blue', label: 'Biru', token: 'var(--c-blue)' },
  { id: 'green', label: 'Hijau', token: 'var(--c-green)' },
  { id: 'purple', label: 'Ungu', token: 'var(--c-purple)' },
  { id: 'aqua', label: 'Aqua', token: 'var(--c-aqua)' },
]

export const DISC_SKINS: readonly { id: DiscSkinId; label: string }[] = [
  { id: 'flat', label: 'Polos' },
  { id: 'ring', label: 'Cincin' },
  { id: 'star', label: 'Bintang' },
  { id: 'diamond', label: 'Wajik' },
  { id: 'target', label: 'Target' },
  { id: 'bolt', label: 'Petir' },
]

export function discColorToken(id: DiscColorId): string {
  return DISC_COLORS.find((c) => c.id === id)?.token ?? 'var(--c-red)'
}

export function discColorLabel(id: DiscColorId): string {
  return DISC_COLORS.find((c) => c.id === id)?.label ?? id
}
