import { classifyChannel, parseEventPayload } from '@weighrelay/shared'
import type { Env } from './env'
import { json, readJson } from './http'
import { hit, LIMITS, requestMeta } from './security'

export const MAX_EVENT_BYTES = 4 * 1024

/**
 * POST /v1/events: cookieless first-party funnel counter. Accepts the text/plain bodies that
 * navigator.sendBeacon sends (no CORS preflight). Stores no identifiers beyond a random
 * per-page-view id that the browser keeps in memory only.
 */
export async function handleEvents(request: Request, env: Env, client: string): Promise<Response> {
  const parsed = parseEventPayload(await readJson(request, MAX_EVENT_BYTES))
  if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400)
  if (!(await hit(env.DB, LIMITS.events, client))) return json({ ok: false, error: 'rate_limited' }, 429)
  const e = parsed.value
  const meta = requestMeta(request)
  await env.DB.prepare(
    `INSERT INTO events (ts, name, pv_id, experiment_id, variant, page_path, channel, utm_source, utm_medium, utm_campaign, geo_country, device_class, params)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`,
  )
    .bind(
      new Date().toISOString(),
      e.name,
      e.pv_id,
      e.experiment_id,
      e.variant,
      e.path,
      classifyChannel(e.attribution),
      e.attribution.utm_source ?? null,
      e.attribution.utm_medium ?? null,
      e.attribution.utm_campaign ?? null,
      meta.geoCountry,
      meta.deviceClass,
      Object.keys(e.params).length ? JSON.stringify(e.params) : null,
    )
    .run()
  return new Response(null, { status: 204 })
}
