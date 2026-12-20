import { createHash } from 'node:crypto'

export function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf-8').digest('hex')
}

export function hashPlayerId(clientUuid: string): string {
  const salt = process.env.SERVER_SALT?.trim()
  if (!salt) {
    throw new Error('SERVER_SALT environment variable is required')
  }
  return sha256Hex(`${salt}:${clientUuid.trim()}`)
}

export function isValidClientUuid(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    raw.trim(),
  )
}

export function sanitizeDisplayName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const cleaned = raw
    // Strip control (Cc) and format (Cf, e.g. zero-width space, soft hyphen)
    // characters so they cannot visually imitate another name or slip past
    // the unique index.
    .replace(/[\p{Cc}\p{Cf}<>`]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24)
  if (!cleaned) return null
  if (/^anonymous#\d+$/i.test(cleaned)) return null
  return cleaned
}
