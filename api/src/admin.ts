import { TRACKED_EVENTS, toCsv } from '@weighrelay/shared'
import type { Env } from './env'
import { text } from './http'

const RESPONSE_COLUMNS = [
  'id',
  'created_at',
  'updated_at',
  'status',
  'signed_up_at',
  'signup_count',
  'email',
  'contact_consent',
  'consent_text_version',
  'problem_signal',
  'scale_brand',
  'scale_model',
  'garmin_device',
  'phone_os',
  'country_selected',
  'workaround',
  'measurements',
  'price_choice',
  'price_amount_cents',
  'price_currency',
  'price_position',
  'price_order',
  'comment',
  'channel',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'click_id_type',
  'referrer_host',
  'landing_path',
  'prefill_brand',
  'geo_country',
  'device_class',
  'accept_language',
  'experiment_id',
  'variant',
  'cta_text',
  'last_stage',
  'merged_into',
  'spam_flags',
] as const

/** Which rows each `include` value exports. "responses" = every real respondent, one row per person-visit. */
const RESPONSE_FILTERS: Record<string, string> = {
  signups: "status = 'signup'",
  responses: "status IN ('anonymous', 'signup')",
  spam: "status = 'spam'",
  all: '1 = 1',
}

const SUMMARY_DIMENSIONS = [
  'experiment_id',
  'problem_signal',
  'channel',
  'scale_brand',
  'garmin_device',
  'phone_os',
  'price_choice',
  'workaround',
  'geo_country',
  'country_selected',
  'device_class',
  'utm_campaign',
] as const

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function since(url: URL): string | Response {
  const value = url.searchParams.get('since') ?? '1970-01-01'
  return DATE_RE.test(value) ? value : text('since must be YYYY-MM-DD', 400)
}

function csvResponse(name: string, columns: readonly string[], rows: Record<string, unknown>[]): Response {
  const day = new Date().toISOString().slice(0, 10)
  return new Response(toCsv(columns, rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="weighrelay-${name}-${day}.csv"`,
      'Cache-Control': 'no-store, private',
    },
  })
}

function parseJsonList(value: unknown): unknown {
  if (typeof value !== 'string') return value
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : value
  } catch {
    return value
  }
}

async function responsesCsv(env: Env, url: URL): Promise<Response> {
  const include = url.searchParams.get('include') ?? 'signups'
  const filter = RESPONSE_FILTERS[include]
  if (!filter) return text(`include must be one of: ${Object.keys(RESPONSE_FILTERS).join(', ')}`, 400)
  const from = since(url)
  if (from instanceof Response) return from
  const { results } = await env.DB.prepare(
    `SELECT ${RESPONSE_COLUMNS.join(', ')} FROM responses WHERE ${filter} AND created_at >= ?1 ORDER BY created_at`,
  )
    .bind(from)
    .all<Record<string, unknown>>()
  const rows = results.map((row) => ({
    ...row,
    measurements: parseJsonList(row.measurements),
    price_order: parseJsonList(row.price_order),
  }))
  return csvResponse(`responses-${include}`, RESPONSE_COLUMNS, rows)
}

async function eventsCsv(env: Env, url: URL): Promise<Response> {
  const mode = url.searchParams.get('mode') ?? 'daily'
  const from = since(url)
  if (from instanceof Response) return from
  if (mode === 'raw') {
    const columns = ['id', 'ts', 'name', 'pv_id', 'experiment_id', 'variant', 'page_path', 'channel', 'utm_source', 'utm_medium', 'utm_campaign', 'geo_country', 'device_class', 'params']
    const { results } = await env.DB.prepare(`SELECT ${columns.join(', ')} FROM events WHERE ts >= ?1 ORDER BY id`)
      .bind(from)
      .all<Record<string, unknown>>()
    return csvResponse('events-raw', columns, results)
  }
  if (mode !== 'daily') return text('mode must be daily or raw', 400)
  const columns = ['day', 'name', 'channel', 'geo_country', 'page_path', 'events', 'page_views']
  const { results } = await env.DB.prepare(
    `SELECT substr(ts, 1, 10) AS day, name, channel, geo_country, page_path, COUNT(*) AS events, COUNT(DISTINCT pv_id) AS page_views
     FROM events WHERE ts >= ?1
     GROUP BY day, name, channel, geo_country, page_path
     ORDER BY day, name, channel, geo_country, page_path`,
  )
    .bind(from)
    .all<Record<string, unknown>>()
  return csvResponse('events-daily', columns, results)
}

/**
 * One CSV answering the experiment's questions at a glance: the funnel (page views reaching each
 * event) and, for each survey/attribution dimension, how many respondents and signups it has.
 */
async function summaryCsv(env: Env, url: URL): Promise<Response> {
  const from = since(url)
  if (from instanceof Response) return from
  const real = "status IN ('anonymous', 'signup') AND created_at >= ?1"
  const statements = [
    env.DB.prepare('SELECT name AS value, COUNT(DISTINCT pv_id) AS count FROM events WHERE ts >= ?1 GROUP BY name').bind(from),
    ...SUMMARY_DIMENSIONS.map((column) =>
      env.DB.prepare(
        `SELECT COALESCE(${column}, '(none)') AS value, COUNT(*) AS count, SUM(status = 'signup') AS signups
         FROM responses WHERE ${real} GROUP BY 1 ORDER BY count DESC, value`,
      ).bind(from),
    ),
    env.DB.prepare(
      `SELECT j.value AS value, COUNT(*) AS count, SUM(r.status = 'signup') AS signups
       FROM responses r, json_each(r.measurements) j WHERE r.status IN ('anonymous', 'signup') AND r.created_at >= ?1
       GROUP BY 1 ORDER BY count DESC, value`,
    ).bind(from),
    env.DB.prepare(
      `SELECT channel || ' / ' || COALESCE(price_choice, '(none)') AS value, COUNT(*) AS count, SUM(status = 'signup') AS signups
       FROM responses WHERE ${real} GROUP BY 1 ORDER BY value`,
    ).bind(from),
  ]
  const [funnel, ...rest] = await env.DB.batch<Record<string, unknown>>(statements)
  const order = new Map<string, number>(TRACKED_EVENTS.map((name, i) => [name, i]))
  const rows: Record<string, unknown>[] = (funnel?.results ?? [])
    .sort((a, b) => (order.get(String(a.value)) ?? 99) - (order.get(String(b.value)) ?? 99))
    .map((r) => ({ section: 'funnel_page_views', ...r }))
  const sections = [...SUMMARY_DIMENSIONS, 'measurements', 'channel_x_price_choice']
  rest.forEach((result, i) => rows.push(...result.results.map((r) => ({ section: sections[i], ...r }))))
  return csvResponse('summary', ['section', 'value', 'count', 'signups'], rows)
}

export async function handleAdmin(env: Env, url: URL): Promise<Response> {
  switch (url.pathname) {
    case '/v1/admin/responses.csv':
      return responsesCsv(env, url)
    case '/v1/admin/events.csv':
      return eventsCsv(env, url)
    case '/v1/admin/summary.csv':
      return summaryCsv(env, url)
    default:
      return text('Not found', 404)
  }
}
