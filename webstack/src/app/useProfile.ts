import { useCallback, useState } from 'react'
import {
  readName,
  readOpponent,
  readStats,
  writeName,
  writeOpponent,
  writeStats,
} from './storage'
import type { Stats } from './storage'
import { OPPONENT_ORDER } from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
import type { Status } from '@/game/session'

const storedOpponent = (): OpponentKind | null => {
  const saved = readOpponent()
  return OPPONENT_ORDER.find((kind) => kind === saved) ?? null
}

export type Profile = {
  name: string
  stats: Stats
  opponent: OpponentKind | null
  setName: (name: string) => void
  setOpponent: (kind: OpponentKind) => void
  record: (status: Status) => void
}

/** Nama, rekor, dan lawan terakhir disimpan di localStorage browser. */
export function useProfile(): Profile {
  const [name, setNameState] = useState<string>(readName)
  const [stats, setStats] = useState<Stats>(readStats)
  const [opponent, setOpponentState] = useState<OpponentKind | null>(
    storedOpponent,
  )

  const setName = useCallback((value: string) => {
    setNameState(value)
    writeName(value)
  }, [])

  const setOpponent = useCallback((kind: OpponentKind) => {
    setOpponentState(kind)
    writeOpponent(kind)
  }, [])

  const record = useCallback((status: Status) => {
    if (status === 'playing') return
    setStats((previous) => {
      const next: Stats =
        status === 'win'
          ? { ...previous, win: previous.win + 1 }
          : status === 'lose'
            ? { ...previous, lose: previous.lose + 1 }
            : { ...previous, draw: previous.draw + 1 }
      writeStats(next)
      return next
    })
  }, [])

  return { name, stats, opponent, setName, setOpponent, record }
}
