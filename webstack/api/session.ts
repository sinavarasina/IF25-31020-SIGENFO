import { hashPlayerId, isValidClientUuid } from './_lib/crypto.js'
import { jsonResponse, optionsResponse } from './_lib/http.js'
import { issueSessionNonce } from './_lib/sessionStore.js'
import type { ModelId } from './_lib/sessionStore.js'

export function OPTIONS(req: Request): Response {
  return optionsResponse(req)
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = (await req.json().catch(() => null)) as {
      clientUuid?: unknown
      modelId?: unknown
    } | null
    if (!body || !isValidClientUuid(body.clientUuid)) {
      return jsonResponse(req, { error: 'invalid_client_uuid' }, 400)
    }
    if (body.modelId !== 'q-network' && body.modelId !== 'linear-q') {
      return jsonResponse(req, { error: 'invalid_model_id' }, 400)
    }
    const playerId = hashPlayerId(body.clientUuid)
    const session = await issueSessionNonce(playerId, body.modelId as ModelId)
    return jsonResponse(req, session, 200)
  } catch (err) {
    console.error('[session]', err)
    return jsonResponse(req, { error: 'internal_error' }, 500)
  }
}
