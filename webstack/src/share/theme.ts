import type { GameResult } from '@/game/session'

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1920

export const CARD_FONT =
  'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

export const RESULT_COLOR: Record<GameResult, string> = {
  win: '#22c55e',
  lose: '#ef4444',
  draw: '#8b97b5',
}

export const RESULT_NOTE: Record<GameResult, string> = {
  win: 'Empat disc sejajar sebelum AI.',
  lose: 'AI menyusun empat lebih dulu. Coba lagi!',
  draw: 'Papan penuh, tidak ada yang menang.',
}
