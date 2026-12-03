import { classifyChannel, parseResponsePayload, type ResponsePayload } from '@weighrelay/shared'
import type { Env } from './env'
import { json, readJson } from './http'
import { hit, LIMITS, requestMeta, verifyTurnstile, type RequestMeta } from './security'

export const MAX_RESPONSE_BYTES = 8 * 1024
const DEFAULT_MIN_SUBMIT_MS = 3000

type Row = Record<string, string | number | null>

/** Answers that are overwritten by every save (the client always sends a full snapshot). */
function snapshot(p: ResponsePayload, now: string): Row {
  const a = p.answers
  return {
    updated_at: now,
    last_stage: p.stage,
    problem_signal: a.problem_signal,
    scale_brand: a.scale_brand,
    prefill_brand: p.prefill_brand,
    scale_model: a.scale_model,
    garmin_device: a.garmin_device,
    phone_os: a.phone_os,
    country_selected: a.country,
    workaround: a.workaround,
    measurements: a.measurements.length ? JSON.stringify(a.measurements) : null,
    price_choice: a.price_choice,
    price_amount_cents: a.price_amount_cents,
    price_currency: a.price_currency,
    price_position: a.price_position,
    price_order: a.price_order.length ? JSON.stringify(a.price_order) : null,
  }
}

/** First-touch data: written when the row is created and never changed afterwards. */
function firstTouch(p: ResponsePayload, meta: RequestMeta, now: string): Row {
  const t = p.attribution
  return {
    id: p.response_id,
    created_at: now,
    experiment_id: p.experiment_id,
    variant: p.variant,
    cta_text: p.cta_text,
    channel: classifyChannel(t),
    utm_source: t.utm_source ?? null,
    utm_medium: t.utm_medium ?? null,
    utm_campaign: t.utm_campaign ?? null,
    utm_term: t.utm_term ?? null,
    utm_content: t.utm_content ?? null,
    click_id_type: t.click_id_type ?? null,
    referrer_host: t.referrer_host ?? null,
    landing_path: p.landing_path,
    geo_country: meta.geoCountry,
    device_class: meta.deviceClass,
    accept_language: meta.acceptLanguage,
  }
}

/**
 * INSERT … ON CONFLICT(id) DO UPDATE. `update` maps column → SQL expression; `null` means
 * "take the new value" (excluded.<column>). Column names come from this module, never from input.
 */
function upsert(db: D1Database, values: Row, update: Record<string, string | null>, onlyIfStatusIn: string[]) {
  const columns = Object.keys(values)
  const sets = Object.entries(update).map(([column, expr]) => `${column} = ${expr ?? `excluded.${column}`}`)
  const statuses = onlyIfStatusIn.map((s) => `'${s}'`).join(', ')
  const sql =
    `INSERT INTO responses (${columns.join(', ')}) VALUES (${columns.map((_, i) => `?${i + 1}`).join(', ')}) ` +
    `ON CONFLICT(id) DO UPDATE SET ${sets.join(', ')} WHERE responses.status IN (${statuses})`
  return db.prepare(sql).bind(...Object.values(values))
}

const takeNew = (row: Row) => Object.fromEntries(Object.keys(row).map((k) => [k, null]))

function saveSnapshot(db: D1Database, p: ResponsePayload, meta: RequestMeta, now: string) {
  const answers = snapshot(p, now)
  return upsert(db, { ...firstTouch(p, meta, now), ...answers, status: 'anonymous' }, takeNew(answers), ['anonymous', 'signup'])
}

function saveSpam(db: D1Database, p: ResponsePayload, meta: RequestMeta, now: string, flags: string[]) {
  const values = { ...snapshot(p, now), email: p.email, comment: p.comment, spam_flags: flags.join(','), status: 'spam' }
  return upsert(db, { ...firstTouch(p, meta, now), ...values }, takeNew(values), ['anonymous', 'spam'])
}

function signupValues(p: ResponsePayload, now: string): Row {
  return {
    ...snapshot(p, now),
    status: 'signup',
    merged_into: null,
    email: p.email,
    comment: p.comment,
    contact_consent: 1,
    consent_text_version: p.consent_text_version,
    signed_up_at: now,
    signup_count: 1,
  }
}

function saveSignupRow(db: D1Database, p: ResponsePayload, meta: RequestMeta, now: string) {
  const values = signupValues(p, now)
  return upsert(
    db,
    { ...firstTouch(p, meta, now), ...values },
    {
      ...takeNew(values),
      signed_up_at: 'COALESCE(responses.signed_up_at, excluded.signed_up_at)',
      // A repeated submit from the same page view is not a new signup.
      signup_count: "CASE WHEN responses.status = 'signup' THEN responses.signup_count ELSE 1 END",
    },
    ['anonymous', 'signup', 'merged'],
  )
}

/** Updates the existing signup for this email with the latest non-empty answers. */
function mergeIntoExisting(db: D1Database, targetId: string, p: ResponsePayload, now: string) {
  const a = p.answers
  const priceChosen = a.price_choice !== null
  return db
    .prepare(
      `UPDATE responses SET
        updated_at = ?2,
        last_stage = 'signup',
        scale_brand = COALESCE(?3, scale_brand),
        scale_model = COALESCE(?4, scale_model),
        garmin_device = COALESCE(?5, garmin_device),
        phone_os = COALESCE(?6, phone_os),
        country_selected = COALESCE(?7, country_selected),
        workaround = COALESCE(?8, workaround),
        measurements = COALESCE(?9, measurements),
        price_choice = CASE WHEN ?10 THEN ?11 ELSE price_choice END,
        price_amount_cents = CASE WHEN ?10 THEN ?12 ELSE price_amount_cents END,
        price_currency = CASE WHEN ?10 THEN ?13 ELSE price_currency END,
        price_position = CASE WHEN ?10 THEN ?14 ELSE price_position END,
        price_order = CASE WHEN ?10 THEN ?15 ELSE price_order END,
        comment = COALESCE(?16, comment),
        contact_consent = 1,
        consent_text_version = ?17,
        signup_count = signup_count + 1,
        problem_signal = COALESCE(?18, problem_signal)
      WHERE id = ?1 AND status = 'signup'`,
    )
    .bind(
      targetId,
      now,
      a.scale_brand,
      a.scale_model,
      a.garmin_device,
      a.phone_os,
      a.country,
      a.workaround,
      a.measurements.length ? JSON.stringify(a.measurements) : null,
      priceChosen ? 1 : 0,
      a.price_choice,
      a.price_amount_cents,
      a.price_currency,
      a.price_position,
      a.price_order.length ? JSON.stringify(a.price_order) : null,
      p.comment,
      p.consent_text_version,
      a.problem_signal,
    )
}

function markMerged(db: D1Database, p: ResponsePayload, meta: RequestMeta, now: string, targetId: string) {
  const values = { ...snapshot(p, now), status: 'merged', merged_into: targetId, email: null, signed_up_at: now }
  return upsert(db, { ...firstTouch(p, meta, now), ...values }, takeNew(values), ['anonymous', 'signup', 'merged'])
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed/i.test(error.message)
}

async function saveSignup(db: D1Database, p: ResponsePayload, meta: RequestMeta, now: string, retry = true): Promise<void> {
  const existing = await db
    .prepare("SELECT id FROM responses WHERE email = ?1 AND status = 'signup'")
    .bind(p.email)
    .first<{ id: string }>()
  try {
    if (!existing || existing.id === p.response_id) {
      await saveSignupRow(db, p, meta, now).run()
    } else {
      await db.batch([mergeIntoExisting(db, existing.id, p, now), markMerged(db, p, meta, now, existing.id)])
    }
  } catch (error) {
    // Two signups with the same email raced each other: the second one becomes a merge.
    if (retry && isUniqueViolation(error)) return saveSignup(db, p, meta, now, false)
    throw error
  }
}

function spamFlags(p: ResponsePayload, env: Env): string[] {
  const flags: string[] = []
  if (p.hp) flags.push('honeypot')
  const minMs = Number(env.MIN_SUBMIT_MS) || DEFAULT_MIN_SUBMIT_MS
  if (p.elapsed_ms === null) flags.push('no_timing')
  else if (p.elapsed_ms < minMs) flags.push('too_fast')
  return flags
}

/**
 * POST /v1/responses. Always answers `{ ok: true }` for accepted payloads, whether the email was
 * new, already registered or flagged as spam, so the endpoint can't be used to probe the list.
 */
export async function handleResponses(request: Request, env: Env, client: string): Promise<Response> {
  const parsed = parseResponsePayload(await readJson(request, MAX_RESPONSE_BYTES))
  if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400)
  if (!(await hit(env.DB, LIMITS.responses, client))) {
    return json({ ok: false, error: 'rate_limited' }, 429, { 'Retry-After': String(LIMITS.responses.windowSeconds) })
  }
  const p = parsed.value
  const meta = requestMeta(request)
  const now = new Date().toISOString()

  if (p.stage !== 'signup') {
    await saveSnapshot(env.DB, p, meta, now).run()
    return json({ ok: true })
  }
  const flags = spamFlags(p, env)
  if (flags.length) {
    await saveSpam(env.DB, p, meta, now, flags).run()
    return json({ ok: true })
  }
  if (env.TURNSTILE_SECRET_KEY) {
    const passed = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, p.turnstile_token, request.headers.get('CF-Connecting-IP'))
    if (!passed) return json({ ok: false, error: 'verification_failed' }, 400)
  }
  await saveSignup(env.DB, p, meta, now)
  return json({ ok: true })
}
