import { getPool } from './db.js'
import { upsertPlayerName } from './playerUpsert.js'
import type { MatchOutcome } from './policy.js'
import type { ModelId } from './sessionStore.js'

export function pointsFor(modelId: ModelId, outcome: MatchOutcome): number {
  if (modelId === 'q-network') {
    if (outcome === 'win') return 3
    if (outcome === 'draw') return 1
    return 0
  }
  return outcome === 'win' ? 1 : 0
}

export type RecordMatchInput = {
  playerId: string
  displayName: string | null
  movesStr: string
  movesHash: string
  moveCount: number
  humanSide: 1 | 2
  modelId: ModelId
  modelEpisode: number
  outcome: MatchOutcome
}

export async function recordVerifiedMatch(input: RecordMatchInput): Promise<{
  pointsAwarded: number
  duplicateLine: boolean
  nameTaken: boolean
  player: { playerId: string; displayName: string; score: number }
}> {
  const client = await getPool().connect()
  try {
    await client.query('begin')
    const nameTaken = await upsertPlayerName(
      client,
      input.playerId,
      input.displayName,
    )
    const inserted = await client.query(
      `insert into raw_matches (
         player_id, moves, moves_hash, human_side, model_id, model_episode, outcome
       ) values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (player_id, moves_hash) do nothing
       returning match_id`,
      [
        input.playerId,
        input.movesStr,
        input.movesHash,
        input.humanSide,
        input.modelId,
        input.modelEpisode,
        input.outcome,
      ],
    )
    const duplicateLine = (inserted.rowCount ?? 0) === 0
    const pts = duplicateLine ? 0 : pointsFor(input.modelId, input.outcome)
    const isQWin =
      !duplicateLine && input.modelId === 'q-network' && input.outcome === 'win'
    const isQDraw =
      !duplicateLine &&
      input.modelId === 'q-network' &&
      input.outcome === 'draw'
    const isLWin =
      !duplicateLine && input.modelId === 'linear-q' && input.outcome === 'win'
    const bestMoves = isQWin ? input.moveCount : null
    const updated = await client.query<{
      player_id: string
      display_name: string
      score: number
    }>(
      `update players
       set score = score + $2,
           wins_qnet = wins_qnet + $3,
           draws_qnet = draws_qnet + $4,
           wins_linear = wins_linear + $5,
           games_ranked = games_ranked + $6,
           best_win_moves = case
             when $7::smallint is null then best_win_moves
             when best_win_moves is null then $7::smallint
             else least(best_win_moves, $7::smallint)
           end,
           updated_at = now()
       where player_id = $1
       returning player_id,
                 coalesce(display_name, 'Anonymous#' || anon_number::text) as display_name,
                 score`,
      [
        input.playerId,
        pts,
        isQWin ? 1 : 0,
        isQDraw ? 1 : 0,
        isLWin ? 1 : 0,
        duplicateLine ? 0 : 1,
        bestMoves,
      ],
    )
    await client.query('commit')
    const row = updated.rows[0]
    return {
      pointsAwarded: pts,
      duplicateLine,
      nameTaken,
      player: {
        playerId: row.player_id,
        displayName: row.display_name,
        score: row.score,
      },
    }
  } catch (err) {
    await client.query('rollback')
    throw err
  } finally {
    client.release()
  }
}
