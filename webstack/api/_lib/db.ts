import { Pool } from 'pg'

let poolInstance: Pool | null = null

export function getPool(): Pool {
  if (poolInstance) return poolInstance
  const url = process.env.DATABASE_URL?.trim()
  if (!url) {
    throw new Error('DATABASE_URL environment variable is required')
  }
  const needsSsl =
    url.includes('sslmode=require') ||
    (!url.includes('localhost') && !url.includes('127.0.0.1'))
  poolInstance = new Pool({
    connectionString: url,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  })
  return poolInstance
}

const modelCache = new Map<
  string,
  { expiresAt: number; episode: number; artifact: Record<string, unknown> }
>()

export async function loadActiveModel(modelId: string): Promise<{
  episode: number
  artifact: Record<string, unknown>
} | null> {
  const cached = modelCache.get(modelId)
  if (cached && cached.expiresAt > Date.now()) {
    return { episode: cached.episode, artifact: cached.artifact }
  }
  const { rows } = await getPool().query<{
    episode: number
    artifact: Record<string, unknown>
  }>(
    'select episode, artifact from active_models where model_id = $1 limit 1',
    [modelId],
  )
  const first = rows[0]
  if (!first) return null
  modelCache.set(modelId, {
    expiresAt: Date.now() + 5 * 60 * 1000,
    episode: first.episode,
    artifact: first.artifact,
  })
  return first
}
