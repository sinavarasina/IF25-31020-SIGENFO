import { useCallback, useEffect, useState } from 'react'
import { createBoard, legalColumns, otherSide } from '@/game/board'
import { humanSideFor } from '@/game/first-move'
import type { FirstMove } from '@/game/first-move'
import { newSession, playMove } from '@/game/session'
import type { Session } from '@/game/session'
import { opponentMove } from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
import type { ModelArtifact } from '@/model/artifact'

export const THINKING_MS = 340

export type GameState = {
  session: Session
  gameId: number
  legal: number[]
  thinking: boolean
  /** Permainan berikutnya; pada mode otomatis sisi ikut bergantian. */
  reset: () => void
  /** Mulai dari permainan pertama (dipakai saat lawan atau urutan diubah). */
  restart: (mode?: FirstMove) => void
  playHuman: (column: number) => void
}

export function useGame(
  opponent: OpponentKind,
  trained: ModelArtifact | null,
  firstMove: FirstMove,
): GameState {
  const [round, setRound] = useState(0)
  const [session, setSession] = useState<Session>(() =>
    newSession(createBoard(), humanSideFor(firstMove, 0)),
  )
  const [gameId, setGameId] = useState(0)

  const start = useCallback((mode: FirstMove, nextRound: number) => {
    setRound(nextRound)
    setSession(newSession(createBoard(), humanSideFor(mode, nextRound)))
    setGameId((id) => id + 1)
  }, [])

  const reset = useCallback(
    () => start(firstMove, round + 1),
    [firstMove, round, start],
  )

  const restart = useCallback(
    (mode: FirstMove = firstMove) => start(mode, 0),
    [firstMove, start],
  )

  const playHuman = useCallback((column: number) => {
    setSession((previous) => playMove(previous, column, previous.human))
  }, [])

  const agentTurn =
    session.status === 'playing' && session.turn !== session.human

  useEffect(() => {
    if (!agentTurn) return
    const board = session.board
    const agent = otherSide(session.human)
    const timer = window.setTimeout(() => {
      const column = opponentMove(opponent, board, agent, trained, Math.random)
      if (column >= 0) {
        setSession((previous) => playMove(previous, column, agent))
      }
    }, THINKING_MS)

    return () => window.clearTimeout(timer)
  }, [agentTurn, session.board, session.human, opponent, trained])

  return {
    session,
    gameId,
    legal:
      agentTurn || session.status !== 'playing'
        ? []
        : legalColumns(session.board),
    thinking: agentTurn,
    reset,
    restart,
    playHuman,
  }
}
