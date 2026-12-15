import type { GameResult } from '@/game/session'

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1920

export const CARD_FONT =
  'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

export type CardPalette = {
  bg: string
  surface: string
  surfaceAlt: string
  text: string
  muted: string
  faint: string
  accent: string
  win: string
  lose: string
  draw: string
  boardBg: string
  cellBg: string
  p1Color: string
  p2Color: string
  discInk: string
  winRing: string
}

const cssVar = (styles: CSSStyleDeclaration, name: string, fallback: string) =>
  styles.getPropertyValue(name).trim() || fallback

export function readCardPalette(): CardPalette {
  const s = getComputedStyle(document.documentElement)
  return {
    bg: cssVar(s, '--bg', '#282828'),
    surface: cssVar(s, '--surface', '#32302f'),
    surfaceAlt: cssVar(s, '--surface-alt', '#3c3836'),
    text: cssVar(s, '--text', '#ebdbb2'),
    muted: cssVar(s, '--muted', '#a89984'),
    faint: cssVar(s, '--faint', '#928374'),
    accent: cssVar(s, '--accent', '#fe8019'),
    win: cssVar(s, '--green', '#b8bb26'),
    lose: cssVar(s, '--red', '#fb4934'),
    draw: cssVar(s, '--muted', '#a89984'),
    boardBg: cssVar(s, '--board-bg', '#3c3836'),
    cellBg: cssVar(s, '--cell-bg', '#1d2021'),
    p1Color: cssVar(s, '--p1-color', '#fb4934'),
    p2Color: cssVar(s, '--p2-color', '#fabd2f'),
    discInk: cssVar(s, '--disc-ink', '#1d2021'),
    winRing: cssVar(s, '--disc-win-ring', '#fbf1c7'),
  }
}

export function resultColor(palette: CardPalette, result: GameResult): string {
  if (result === 'win') return palette.win
  if (result === 'lose') return palette.lose
  return palette.draw
}
