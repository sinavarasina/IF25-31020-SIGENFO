import { useCallback, useEffect, useState } from 'react'
import {
  readFirstMove,
  readName,
  readOpponent,
  readStats,
  writeFirstMove,
  writeName,
  writeOpponent,
  writeStats,
} from './storage'
import { OPPONENT_ORDER } from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
import { FIRST_MOVE_ORDER } from '@/game/first-move'
import type { FirstMove } from '@/game/first-move'
import type { Stats, Status } from '@/game/session'

const storedOpponent = (): OpponentKind | null => {
  const saved = readOpponent()
  return OPPONENT_ORDER.find((kind) => kind === saved) ?? null
}

const storedFirstMove = (): FirstMove => {
  const saved = readFirstMove()
  return FIRST_MOVE_ORDER.find((mode) => mode === saved) ?? 'auto'
}

export type Profile = {
  name: string
  stats: Stats
  opponent: OpponentKind | null
  firstMove: FirstMove
  setName: (name: string) => void
  setOpponent: (kind: OpponentKind) => void
  setFirstMove: (mode: FirstMove) => void
  record: (status: Status) => void
}

/** Nama, rekor, lawan, dan urutan langkah disimpan di localStorage browser. */
export function useProfile(): Profile {
  const [name, setNameState] = useState<string>(readName)
  const [stats, setStats] = useState<Stats>(readStats)
  const [opponent, setOpponentState] = useState<OpponentKind | null>(
    storedOpponent,
  )
  const [firstMove, setFirstMoveState] = useState<FirstMove>(storedFirstMove)

  useEffect(() => {
    writeStats(stats)
  }, [stats])

  const setName = useCallback((value: string) => {
    setNameState(value)
    writeName(value)
  }, [])

  const setOpponent = useCallback((kind: OpponentKind) => {
    setOpponentState(kind)
    writeOpponent(kind)
  }, [])

  const setFirstMove = useCallback((mode: FirstMove) => {
    setFirstMoveState(mode)
    writeFirstMove(mode)
  }, [])

  const record = useCallback((status: Status) => {
    if (status === 'playing') return
    setStats((previous) =>
      status === 'win'
        ? { ...previous, win: previous.win + 1 }
        : status === 'lose'
          ? { ...previous, lose: previous.lose + 1 }
          : { ...previous, draw: previous.draw + 1 },
    )
  }, [])

  return {
    name,
    stats,
    opponent,
    firstMove,
    setName,
    setOpponent,
    setFirstMove,
    record,
  }
}
