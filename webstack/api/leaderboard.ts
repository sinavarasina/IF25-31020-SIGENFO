import { jsonResponse, optionsResponse } from './_lib/http.js'
import { fetchTop10 } from './_lib/sessionStore.js'

export function OPTIONS(req: Request): Response {
  return optionsResponse(req)
}

export async function GET(req: Request): Promise<Response> {
  try {
    const entries = await fetchTop10()
    return jsonResponse(req, { entries }, 200, {
      'Cache-Control': 'public, max-age=15, s-maxage=30',
    })
  } catch (err) {
    console.error('[leaderboard]', err)
    return jsonResponse(req, { error: 'internal_error' }, 500)
  }
}
