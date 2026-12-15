export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? ''
  const raw = process.env.ALLOWED_ORIGINS ?? '*'
  const base = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }
  if (raw.trim() === '*') {
    return { ...base, 'Access-Control-Allow-Origin': '*' }
  }
  const allowed = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  const matched = allowed.includes(origin) ? origin : (allowed[0] ?? '')
  return { ...base, 'Access-Control-Allow-Origin': matched, Vary: 'Origin' }
}

export function jsonResponse(
  req: Request,
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  })
}

export function optionsResponse(req: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(req) })
}
