import { useCallback, useEffect, useState } from 'react'
import { createBoard, legalColumns } from '@/game/board'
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
  reset: () => void
  playHuman: (column: number) => void
}

export function useGame(
  opponent: OpponentKind,
  trained: ModelArtifact | null,
): GameState {
  const [session, setSession] = useState<Session>(() =>
    newSession(createBoard()),
  )
  const [gameId, setGameId] = useState(0)

  const reset = useCallback(() => {
    setSession(newSession(createBoard()))
    setGameId((id) => id + 1)
  }, [])

  const playHuman = useCallback((column: number) => {
    setSession((previous) => playMove(previous, column, 1))
  }, [])

  const agentTurn = session.status === 'playing' && session.turn === 2

  useEffect(() => {
    if (!agentTurn) return
    const board = session.board
    const timer = window.setTimeout(() => {
      const column = opponentMove(opponent, board, 2, trained, Math.random)
      if (column >= 0) {
        setSession((previous) => playMove(previous, column, 2))
      }
    }, THINKING_MS)

    return () => window.clearTimeout(timer)
  }, [agentTurn, session.board, opponent, trained])

  return {
    session,
    gameId,
    legal:
      agentTurn || session.status !== 'playing'
        ? []
        : legalColumns(session.board),
    thinking: agentTurn,
    reset,
    playHuman,
  }
}
