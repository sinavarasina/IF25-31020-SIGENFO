import type { PoolClient } from 'pg'

/**
 * Upsert player display name inside an active transaction using a SAVEPOINT.
 * A unique violation (23505) keeps the existing name and returns `nameTaken=true`
 * without aborting the surrounding PostgreSQL transaction (25P02).
 */
export async function upsertPlayerName(
  client: PoolClient,
  playerId: string,
  displayName: string | null,
): Promise<boolean> {
  await client.query('savepoint upsert_player')
  try {
    await client.query(
      `insert into players (player_id, display_name)
       values ($1, $2)
       on conflict (player_id) do update
         set display_name = coalesce(excluded.display_name, players.display_name),
             updated_at = now()`,
      [playerId, displayName],
    )
    await client.query('release savepoint upsert_player')
    return false
  } catch (err) {
    if (
      err &&
      typeof err === 'object' &&
      (err as { code?: string }).code === '23505' &&
      displayName !== null
    ) {
      await client.query('rollback to savepoint upsert_player')
      await client.query('release savepoint upsert_player')
      await client.query(
        `insert into players (player_id, display_name)
         values ($1, null)
         on conflict (player_id) do update
           set updated_at = now()`,
        [playerId],
      )
      return true
    }
    throw err
  }
}
