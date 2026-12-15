import {
  hashPlayerId,
  isValidClientUuid,
  sanitizeDisplayName,
  sha256Hex,
} from './_lib/crypto.js'
import { loadActiveModel } from './_lib/db.js'
import { jsonResponse, optionsResponse } from './_lib/http.js'
import { recordVerifiedMatch } from './_lib/matchStore.js'
import { verifyMatchWithPolicy } from './_lib/policy.js'
import { consumeNonce, withinRateLimit } from './_lib/sessionStore.js'
import type { ModelId } from './_lib/sessionStore.js'

export function OPTIONS(req: Request): Response {
  return optionsResponse(req)
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = (await req.json().catch(() => null)) as {
      clientUuid?: unknown
      nonce?: unknown
      name?: unknown
      moves?: unknown
      humanSide?: unknown
      modelId?: unknown
    } | null
    if (!body || !isValidClientUuid(body.clientUuid)) {
      return jsonResponse(req, { error: 'invalid_client_uuid' }, 400)
    }
    if (!isValidClientUuid(body.nonce)) {
      return jsonResponse(req, { error: 'invalid_nonce' }, 403)
    }
    if (body.modelId !== 'q-network' && body.modelId !== 'linear-q') {
      return jsonResponse(req, { error: 'invalid_model_id' }, 400)
    }
    if (body.humanSide !== 1 && body.humanSide !== 2) {
      return jsonResponse(req, { error: 'invalid_human_side' }, 400)
    }
    if (
      !Array.isArray(body.moves) ||
      !body.moves.every((m) => Number.isInteger(m))
    ) {
      return jsonResponse(req, { error: 'invalid_moves' }, 400)
    }
    const modelId: ModelId = body.modelId
    const playerId = hashPlayerId(body.clientUuid)
    if (!(await consumeNonce(body.nonce, playerId, modelId))) {
      return jsonResponse(req, { error: 'invalid_or_expired_nonce' }, 403)
    }
    if (!(await withinRateLimit(playerId))) {
      return jsonResponse(req, { error: 'rate_limit_exceeded' }, 429)
    }
    const active = await loadActiveModel(modelId)
    if (!active) {
      return jsonResponse(req, { error: 'active_model_not_synced' }, 503)
    }
    const moves = body.moves as number[]
    const check = verifyMatchWithPolicy(moves, body.humanSide, active.artifact)
    if (!check.valid) {
      return jsonResponse(req, { error: check.reason }, 422)
    }
    const movesStr = moves.join('')
    const result = await recordVerifiedMatch({
      playerId,
      displayName: sanitizeDisplayName(body.name),
      movesStr,
      movesHash: sha256Hex(`${modelId}:${body.humanSide}:${movesStr}`),
      moveCount: moves.length,
      humanSide: body.humanSide,
      modelId,
      modelEpisode: active.episode,
      outcome: check.outcome,
    })
    return jsonResponse(req, { outcome: check.outcome, ...result }, 200)
  } catch (err) {
    console.error('[matches]', err)
    return jsonResponse(req, { error: 'internal_error' }, 500)
  }
}
