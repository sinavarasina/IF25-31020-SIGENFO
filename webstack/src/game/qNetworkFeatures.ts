import { COLS, ROWS } from './board'
import { WINDOWS, WINDOWS_AT, landingCell } from './features'
import { scanWindows } from './qNetworkScan'

export const Q_NETWORK_FEATURE_MODE_TACTICAL = 'tactical-v1'
export const Q_NETWORK_FEATURE_MODE_RAW = 'raw-board'

export const TACTICAL_FEATURE_NAMES = [
  'win',
  'blocked_opp_win',
  'opp_reply_wins',
  'opp_has_reply_win',
  'gave_above_win',
  'own_immediate_wins',
  'own_double_threat',
  'own_playable_open_two',
  'opp_playable_open_two',
  'own_open_three',
  'own_open_two',
  'opp_open_three',
  'opp_open_two',
  'blocked_opp_two',
  'own_parity_threats',
  'opp_parity_threats',
  'stacked_own_threat',
  'center_control',
  'row_height',
  'piece_progress',
  'is_first_player',
] as const

export function tacticalActionFeatures(
  board: number[],
  action: number,
): number[] {
  const cell = landingCell(board, action)
  if (cell < 0) return new Array<number>(TACTICAL_FEATURE_NAMES.length).fill(0)
  const row = Math.floor(cell / COLS)
  const totalPieces = board.reduce((acc, v) => acc + (v !== 0 ? 1 : 0), 0)
  const isFirst = totalPieces % 2 === 0
  const ownFavParity = isFirst ? 1 : 0
  const blockedOppWin = WINDOWS_AT[cell].some((w) =>
    w.every((i) => i === cell || board[i] === -1),
  )
  const blockedOppTwo = WINDOWS_AT[cell].filter(
    (w) =>
      w.filter((i) => board[i] === -1).length === 2 &&
      w.every((i) => board[i] !== 1),
  ).length
  const after = board.slice()
  after[cell] = 1
  const win = WINDOWS_AT[cell].some((w) => w.every((i) => after[i] === 1))
  const playable = new Set<number>()
  for (let col = 0; col < COLS; col++) {
    if (after[col] === 0) playable.add(landingCell(after, col))
  }
  const s = scanWindows(after, playable, ownFavParity)
  let oppReply = 0
  let ownImm = 0
  for (const p of playable) {
    if (!win && s.oppThreats.has(p)) oppReply += 1
    if (s.ownThreats.has(p)) ownImm += 1
  }
  const gaveAbove = !win && row > 0 && s.oppThreats.has(cell - COLS)
  let stacked = false
  for (const idx of s.ownThreats) {
    if (s.ownThreats.has(idx - COLS)) stacked = true
  }
  const winCount = WINDOWS.length
  return [
    win ? 1 : 0,
    blockedOppWin ? 1 : 0,
    oppReply / COLS,
    oppReply > 0 ? 1 : 0,
    gaveAbove ? 1 : 0,
    ownImm / COLS,
    ownImm >= 2 && oppReply === 0 ? 1 : 0,
    Math.min(1, s.ownP2 / 12),
    win ? 0 : Math.min(1, s.oppP2 / 12),
    s.own3 / winCount,
    s.own2 / winCount,
    win ? 0 : s.opp3 / winCount,
    win ? 0 : s.opp2 / winCount,
    Math.min(1, blockedOppTwo / 6),
    Math.min(1, s.ownPar / 12),
    win ? 0 : Math.min(1, s.oppPar / 12),
    stacked ? 1 : 0,
    1 - Math.abs(action - 3) / 3,
    (ROWS - 1 - row) / (ROWS - 1),
    (totalPieces + 1) / (ROWS * COLS),
    isFirst ? 1 : 0,
  ]
}
