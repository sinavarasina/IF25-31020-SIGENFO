import { applyMove, findWin, isFull } from './board'
import type { Board, Coord, Player } from './board'

export type GameResult = 'win' | 'lose' | 'draw'
export type Status = 'playing' | GameResult
export type Stats = { win: number; lose: number; draw: number }

export const RESULT_TITLE: Record<GameResult, string> = {
  win: 'KAMU MENANG',
  lose: 'AI MENANG',
  draw: 'SERI',
}

export type MoveRecord = {
  id: number
  player: Player
  column: number
}

export type Session = {
  board: Board
  turn: Player
  status: Status
  winCells: Coord[]
  lastMove: Coord | null
  moves: MoveRecord[]
  nextId: number
}

const HUMAN: Player = 1
const AGENT: Player = 2

export function newSession(board: Board): Session {
  return {
    board,
    turn: HUMAN,
    status: 'playing',
    winCells: [],
    lastMove: null,
    moves: [],
    nextId: 0,
  }
}

/** Satu langkah; mengembalikan sesi yang sama bila langkah tidak sah. */
export function playMove(
  session: Session,
  column: number,
  player: Player,
): Session {
  if (session.status !== 'playing' || session.turn !== player) return session
  const played = applyMove(session.board, column, player)
  if (!played) return session

  const board = played.board
  const moves = [...session.moves, { id: session.nextId, player, column }]
  const base: Session = {
    ...session,
    board,
    turn: player === HUMAN ? AGENT : HUMAN,
    lastMove: [played.row, column],
    moves,
    nextId: session.nextId + 1,
  }

  const win = findWin(board)
  if (win) {
    return {
      ...base,
      status: win.player === HUMAN ? 'win' : 'lose',
      winCells: win.cells,
    }
  }
  if (isFull(board)) return { ...base, status: 'draw' }
  return base
}
