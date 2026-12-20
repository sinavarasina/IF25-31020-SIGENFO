import { useCallback, useEffect, useRef, useState } from 'react'
import type { OpponentKind } from '@/agent/opponent'
import type { Session } from '@/game/session'
import {
  fetchTop10Leaderboard,
  issueMatchSession,
  submitRankedMatch,
} from '@/leaderboard/client'
import type {
  LeaderboardEntry,
  LeaderboardState,
  PlayerIdentity,
  SessionTicket,
} from '@/leaderboard/types'
import type { TrainedModelId } from '@/model/catalog'

export type { LeaderboardState } from '@/leaderboard/types'

export type LeaderboardInput = {
  gameId: number
  session: Session
  name: string
  activeOpponent: OpponentKind
  selectedModel: TrainedModelId | null
  selectedModelEpisode: number | null
}

export function useLeaderboard({
  gameId,
  session,
  name,
  activeOpponent,
  selectedModel,
  selectedModelEpisode,
}: LeaderboardInput): LeaderboardState {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [online, setOnline] = useState(false)
  const [loading, setLoading] = useState(true)
  const [me, setMe] = useState<PlayerIdentity | null>(null)
  const [nameTaken, setNameTaken] = useState(false)
  const [activeTicket, setActiveTicket] = useState<{
    gameId: number
    ticket: SessionTicket
  } | null>(null)
  const submittedGameRef = useRef<number | null>(null)

  const refresh = useCallback(() => {
    setLoading(true)
    void fetchTop10Leaderboard().then((res) => {
      setEntries(res.entries)
      setOnline(res.online)
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    void fetchTop10Leaderboard().then((res) => {
      if (cancelled) return
      setEntries(res.entries)
      setOnline(res.online)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (activeOpponent !== 'trained' || selectedModel === null) return
    let cancelled = false
    void issueMatchSession(selectedModel).then((ticket) => {
      if (cancelled || !ticket) return
      setActiveTicket({ gameId, ticket })
      if (ticket.player) setMe(ticket.player)
      // The "name taken" banner refers to the previous submission; a new
      // session starts clean.
      setNameTaken(false)
    })
    return () => {
      cancelled = true
    }
  }, [gameId, activeOpponent, selectedModel])

  useEffect(() => {
    if (session.status === 'playing') return
    if (activeOpponent !== 'trained' || selectedModel === null) return
    if (submittedGameRef.current === gameId) return
    if (!activeTicket || activeTicket.gameId !== gameId) return
    if (activeTicket.ticket.modelId !== selectedModel) return
    submittedGameRef.current = gameId

    void submitRankedMatch({
      nonce: activeTicket.ticket.nonce,
      name,
      moves: session.moves.map((m) => m.column),
      humanSide: session.human,
      modelId: selectedModel,
      modelEpisode: selectedModelEpisode ?? undefined,
    }).then((res) => {
      if (!res) return
      setMe(res.player)
      setNameTaken(res.nameTaken)
      refresh()
    })
  }, [
    gameId,
    activeTicket,
    session.status,
    session.moves,
    session.human,
    name,
    activeOpponent,
    selectedModel,
    selectedModelEpisode,
    refresh,
  ])

  return { entries, online, loading, me, nameTaken, refresh }
}
