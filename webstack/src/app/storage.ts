export type Stats = { win: number; lose: number; draw: number }

const NAME_KEY = 'sigenfo-name'
const STATS_KEY = 'sigenfo-stats'
const OPPONENT_KEY = 'sigenfo-opponent'

export function readName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

export function writeName(name: string): void {
  try {
    localStorage.setItem(NAME_KEY, name)
  } catch {
    // localStorage bisa diblokir; nama hanya pelengkap.
  }
}

export function readStats(): Stats {
  try {
    const raw = localStorage.getItem(STATS_KEY)
    if (!raw) return { win: 0, lose: 0, draw: 0 }
    const parsed = JSON.parse(raw) as Partial<Stats>
    return {
      win: Number(parsed.win) || 0,
      lose: Number(parsed.lose) || 0,
      draw: Number(parsed.draw) || 0,
    }
  } catch {
    return { win: 0, lose: 0, draw: 0 }
  }
}

export function writeStats(stats: Stats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats))
  } catch {
    // sama seperti di atas.
  }
}

export function readOpponent(): string | null {
  try {
    return localStorage.getItem(OPPONENT_KEY)
  } catch {
    return null
  }
}

export function writeOpponent(kind: string): void {
  try {
    localStorage.setItem(OPPONENT_KEY, kind)
  } catch {
    // abaikan.
  }
}
