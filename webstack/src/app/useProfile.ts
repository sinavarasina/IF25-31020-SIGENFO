import { useCallback, useEffect, useState } from 'react'
import {
  readFirstMove,
  readName,
  readOpponent,
  readStats,
  readTrainedModel,
  writeFirstMove,
  writeName,
  writeOpponent,
  writeStats,
  writeTrainedModel,
} from './storage'
import { OPPONENT_ORDER } from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
import { FIRST_MOVE_ORDER } from '@/game/first-move'
import type { FirstMove } from '@/game/first-move'
import type { Stats, Status } from '@/game/session'
import { MODEL_CATALOG } from '@/model/catalog'
import type { TrainedModelId } from '@/model/catalog'

const storedOpponent = (): OpponentKind | null => {
  const saved = readOpponent()
  return OPPONENT_ORDER.find((kind) => kind === saved) ?? null
}

const storedFirstMove = (): FirstMove => {
  const saved = readFirstMove()
  return FIRST_MOVE_ORDER.find((mode) => mode === saved) ?? 'auto'
}

const storedTrainedModel = (): TrainedModelId | null => {
  const saved = readTrainedModel()
  return MODEL_CATALOG.find((entry) => entry.id === saved)?.id ?? null
}

export type Profile = {
  name: string
  stats: Stats
  opponent: OpponentKind | null
  trainedModel: TrainedModelId | null
  firstMove: FirstMove
  setName: (name: string) => void
  setOpponent: (kind: OpponentKind) => void
  setTrainedModel: (id: TrainedModelId) => void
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
  const [trainedModel, setTrainedModelState] = useState<TrainedModelId | null>(
    storedTrainedModel,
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

  const setTrainedModel = useCallback((id: TrainedModelId) => {
    setTrainedModelState(id)
    writeTrainedModel(id)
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
    trainedModel,
    firstMove,
    setName,
    setOpponent,
    setTrainedModel,
    setFirstMove,
    record,
  }
}
