import type { TrainedModelId } from '@/model/catalog'
import type {
  LeaderboardEntry,
  RankedMatchSubmission,
  RankedSubmitResult,
  SessionTicket,
} from './types'

const CLIENT_ID_KEY = 'sigenfo-client-id'
const API_BASE = (
  import.meta.env.VITE_API_BASE_URL as string | undefined
)?.replace(/\/$/, '')

export function isLeaderboardConfigured(): boolean {
  return Boolean(API_BASE)
}

export function getClientUuid(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY)
    if (existing) return existing
    const created = crypto.randomUUID()
    localStorage.setItem(CLIENT_ID_KEY, created)
    return created
  } catch {
    return crypto.randomUUID()
  }
}

async function fetchStaticSnapshot(): Promise<LeaderboardEntry[]> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}leaderboard.json`, {
      cache: 'no-cache',
    })
    if (!res.ok) return []
    const data = (await res.json()) as { entries?: LeaderboardEntry[] }
    return Array.isArray(data.entries) ? data.entries : []
  } catch {
    return []
  }
}

export async function fetchTop10Leaderboard(): Promise<{
  entries: LeaderboardEntry[]
  online: boolean
}> {
  if (API_BASE) {
    try {
      const res = await fetch(`${API_BASE}/api/leaderboard`, {
        cache: 'no-cache',
      })
      if (res.ok) {
        const data = (await res.json()) as { entries?: LeaderboardEntry[] }
        const entries = Array.isArray(data.entries) ? data.entries : []
        return { entries, online: true }
      }
    } catch {
      // Fallback ke snapshot statis bila offline.
    }
  }
  return { entries: await fetchStaticSnapshot(), online: false }
}

export async function issueMatchSession(
  modelId: TrainedModelId,
): Promise<SessionTicket | null> {
  if (!API_BASE) return null
  try {
    const res = await fetch(`${API_BASE}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientUuid: getClientUuid(), modelId }),
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      nonce?: string
      player?: SessionTicket['player']
    }
    if (!data.nonce) return null
    return { nonce: data.nonce, modelId, player: data.player ?? null }
  } catch {
    return null
  }
}

export async function submitRankedMatch(
  payload: RankedMatchSubmission,
): Promise<RankedSubmitResult | null> {
  if (!API_BASE) return null
  try {
    const res = await fetch(`${API_BASE}/api/matches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, clientUuid: getClientUuid() }),
    })
    if (!res.ok) return null
    return (await res.json()) as RankedSubmitResult
  } catch {
    return null
  }
}
