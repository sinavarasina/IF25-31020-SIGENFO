import { getPool } from './db.js'

export type ModelId = 'q-network' | 'linear-q'

export type LeaderboardRow = {
  rank: number
  display_name: string
  score: number
  wins_qnet: number
  draws_qnet: number
  wins_linear: number
  games_ranked: number
  best_win_moves: number | null
  player_id: string
}

export async function fetchTop10(): Promise<LeaderboardRow[]> {
  const { rows } = await getPool().query<LeaderboardRow>(
    `select rank, display_name, score, wins_qnet, draws_qnet,
            wins_linear, games_ranked, best_win_moves, player_id
     from public_leaderboard_top10
     order by rank asc`,
  )
  return rows
}

export async function issueSessionNonce(
  playerId: string,
  modelId: ModelId,
): Promise<{
  nonce: string
  expiresAt: string
  player: { playerId: string; displayName: string; score: number } | null
}> {
  const pool = getPool()
  const nonceRes = await pool.query<{ nonce: string; expires_at: string }>(
    `insert into match_nonces (player_id, model_id, expires_at)
     values ($1, $2, now() + interval '45 minutes')
     returning nonce::text as nonce, expires_at::text as expires_at`,
    [playerId, modelId],
  )
  const playerRes = await pool.query<{
    player_id: string
    display_name: string
    score: number
  }>(
    `select player_id,
            coalesce(display_name, 'Anonymous#' || anon_number::text) as display_name,
            score
     from players
     where player_id = $1
     limit 1`,
    [playerId],
  )
  const existing = playerRes.rows[0]
  return {
    nonce: nonceRes.rows[0].nonce,
    expiresAt: nonceRes.rows[0].expires_at,
    player: existing
      ? {
          playerId: existing.player_id,
          displayName: existing.display_name,
          score: existing.score,
        }
      : null,
  }
}

export async function consumeNonce(
  nonce: string,
  playerId: string,
  modelId: ModelId,
): Promise<boolean> {
  const { rowCount } = await getPool().query(
    `delete from match_nonces
     where nonce = $1::uuid
       and player_id = $2
       and model_id = $3
       and expires_at > now()`,
    [nonce, playerId, modelId],
  )
  return (rowCount ?? 0) > 0
}

export async function withinRateLimit(playerId: string): Promise<boolean> {
  const { rows } = await getPool().query<{ total: number }>(
    `select count(*)::integer as total
     from raw_matches
     where player_id = $1
       and created_at > now() - interval '1 hour'`,
    [playerId],
  )
  return (rows[0]?.total ?? 0) < 30
}
