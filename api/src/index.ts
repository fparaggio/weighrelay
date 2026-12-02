import { handleAdmin } from './admin'
import type { Env } from './env'
import { handleEvents } from './events'
import { allowedOrigin, BASE_HEADERS, corsHeaders, HttpError, json, text, withHeaders } from './http'
import { handleResponses } from './responses'
import { clientKey, purgeRateLimits, requireAdmin } from './security'

const PURGE_PROBABILITY = 0.01

function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) return json({ ok: false, error: error.code }, error.status)
  console.error(error)
  return json({ ok: false, error: 'server_error' }, 500)
}

async function route(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url)
  const path = url.pathname

  if (path === '/v1/health') return json({ ok: true })
  if (path === '/robots.txt') return text('User-agent: *\nDisallow: /\n')

  if (path === '/v1/responses' || path === '/v1/events') {
    const origin = allowedOrigin(request, env)
    if (!origin) return json({ ok: false, error: 'origin_not_allowed' }, 403)
    const cors = corsHeaders(origin)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.method !== 'POST') {
      return withHeaders(json({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST, OPTIONS' }), cors)
    }
    if (Math.random() < PURGE_PROBABILITY) ctx.waitUntil(purgeRateLimits(env.DB))
    const client = await clientKey(request, env)
    const handler = path === '/v1/responses' ? handleResponses : handleEvents
    const response = await handler(request, env, client).catch(errorResponse)
    return withHeaders(response, cors)
  }

  if (path.startsWith('/v1/admin/')) {
    if (request.method !== 'GET') return text('Method not allowed', 405, { Allow: 'GET' })
    const denied = await requireAdmin(request, env, await clientKey(request, env))
    return denied ?? handleAdmin(env, url)
  }

  return json({ ok: false, error: 'not_found' }, 404)
}

export default {
  async fetch(request, env, ctx) {
    const response = await route(request, env, ctx).catch(errorResponse)
    return withHeaders(response, BASE_HEADERS)
  },
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(purgeRateLimits(env.DB))
  },
} satisfies ExportedHandler<Env>
