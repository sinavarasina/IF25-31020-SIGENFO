import { loadActiveModel } from './_lib/db.js'
import { jsonResponse, optionsResponse } from './_lib/http.js'

export function OPTIONS(req: Request): Response {
  return optionsResponse(req)
}

export async function GET(req: Request): Promise<Response> {
  try {
    const id = new URL(req.url).searchParams.get('id')
    if (id !== 'q-network' && id !== 'linear-q') {
      return jsonResponse(req, { error: 'invalid_model_id' }, 400)
    }
    const active = await loadActiveModel(id)
    if (!active) {
      return jsonResponse(req, { error: 'model_not_found' }, 404)
    }
    return jsonResponse(req, active.artifact, 200, {
      'Cache-Control':
        'public, max-age=30, s-maxage=60, stale-while-revalidate=120',
    })
  } catch (err) {
    console.error('[models]', err)
    return jsonResponse(req, { error: 'internal_error' }, 500)
  }
}
