import { jsonResponse, optionsResponse } from './_lib/http.js'

export function OPTIONS(req: Request): Response {
  return optionsResponse(req)
}

export function GET(req: Request): Response {
  return jsonResponse(req, { ok: true })
}
