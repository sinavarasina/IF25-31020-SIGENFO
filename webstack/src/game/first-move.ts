import type { Player } from './board'

export type FirstMove = 'auto' | 'human' | 'agent'

export const FIRST_MOVE_ORDER: readonly FirstMove[] = ['auto', 'human', 'agent']

export const FIRST_MOVE_LABELS: Record<FirstMove, string> = {
  auto: 'Gantian',
  human: 'Kamu dulu',
  agent: 'AI dulu',
}

export const FIRST_MOVE_HINTS: Record<FirstMove, string> = {
  auto: 'Permainan ganjil kamu melangkah dulu, permainan genap AI dulu.',
  human: 'Kamu selalu memegang disc merah dan melangkah lebih dulu.',
  agent: 'AI selalu memegang disc merah; kamu kuning dan melangkah kedua.',
}

/**
 * Sisi manusia pada permainan ke-`round` (0 = permainan pertama).
 * Mode otomatis menggantian sisi tiap permainan supaya keduanya teruji.
 */
export function humanSideFor(mode: FirstMove, round: number): Player {
  if (mode === 'human') return 1
  if (mode === 'agent') return 2
  return round % 2 === 0 ? 1 : 2
}
