import type { Player } from '@/game/board'
import type { TrainedModelId } from '@/model/catalog'

export type LeaderboardEntry = {
  rank: number
  display_name: string
  score: number
  wins_qnet: number
  draws_qnet: number
  wins_linear: number
  games_ranked: number
  best_win_moves: number | null
  player_id?: string
}

export type PlayerIdentity = {
  playerId?: string
  displayName: string
  score: number
}

export type SessionTicket = {
  nonce: string
  modelId: TrainedModelId
  player: PlayerIdentity | null
}

export type RankedMatchSubmission = {
  nonce: string
  name: string
  moves: number[]
  humanSide: Player
  modelId: TrainedModelId
}

export type RankedSubmitResult = {
  pointsAwarded: number
  duplicateLine: boolean
  nameTaken: boolean
  player: PlayerIdentity
}
