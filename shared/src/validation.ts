import { ATTRIBUTION_VALUE_MAX, CLICK_ID_KEYS, UTM_KEYS, type Attribution, type ClickIdType } from './attribution'
import { isTrackedEvent, type EventParams, type TrackedEvent } from './events'

export const LIMITS = {
  email: 254,
  scaleModel: 80,
  comment: 1000,
  ctaText: 120,
  path: 200,
  optionList: 12,
  honeypot: 200,
  turnstileToken: 2048,
  eventParams: 8,
  eventParamValue: 100,
} as const

export const STAGES = ['compatibility', 'pricing', 'signup'] as const
export type Stage = (typeof STAGES)[number]

export interface SurveyAnswers {
  problem_signal: 'yes' | 'somewhat' | 'no' | null
  scale_brand: string | null
  scale_model: string | null
  garmin_device: string | null
  phone_os: string | null
  country: string | null
  workaround: string | null
  measurements: string[]
  price_choice: string | null
  price_amount_cents: number | null
  price_currency: string | null
  /** 1-based position at which the chosen price option was displayed. */
  price_position: number | null
  /** Option ids in the order they were displayed (paid options may be shuffled). */
  price_order: string[]
}

/**
 * One save of the survey. The client always sends a full snapshot of its current answers,
 * so the server can simply overwrite; `stage` says which step triggered the save.
 */
export interface ResponsePayload {
  response_id: string
  stage: Stage
  experiment_id: string
  variant: string | null
  cta_text: string | null
  landing_path: string
  prefill_brand: string | null
  answers: SurveyAnswers
  attribution: Attribution
  email: string | null
  comment: string | null
  contact_consent: boolean
  consent_text_version: string | null
  hp: string | null
  elapsed_ms: number | null
  turnstile_token: string | null
}

export interface EventPayload {
  name: TrackedEvent
  pv_id: string
  experiment_id: string
  variant: string | null
  path: string
  attribution: Attribution
  params: EventParams
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const COUNTRY_RE = /^[A-Z]{2}$/
const CURRENCY_RE = /^[A-Z]{3}$/
const ID_RE = /^[A-Za-z0-9._-]{1,40}$/
const PATH_RE = /^\/[A-Za-z0-9/_.~%-]*$/
const HOST_RE = /^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/
const PARAM_KEY_RE = /^[a-z][a-z0-9_]{0,29}$/
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u2028\u2029\uFEFF]/g
const EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/

class InvalidField extends Error {}

function fail(field: string): never {
  throw new InvalidField(field)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isEmpty(value: unknown): value is null | undefined | '' {
  return value === undefined || value === null || value === ''
}

function optSlug(value: unknown, field: string): string | null {
  if (isEmpty(value)) return null
  if (typeof value !== 'string' || !SLUG_RE.test(value)) fail(field)
  return value
}

function slugList(value: unknown, field: string): string[] {
  if (isEmpty(value)) return []
  if (!Array.isArray(value) || value.length > LIMITS.optionList) fail(field)
  return [...new Set(value.map((v) => optSlug(v, field) ?? fail(field)))]
}

function optMatch(value: unknown, re: RegExp, field: string): string | null {
  if (isEmpty(value)) return null
  if (typeof value !== 'string' || !re.test(value)) fail(field)
  return value
}

function optInt(value: unknown, min: number, max: number, field: string): number | null {
  if (isEmpty(value)) return null
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) fail(field)
  return value
}

/** Strips control/invisible characters, normalises whitespace, trims and truncates. */
export function cleanText(value: unknown, max: number, field: string, multiline = false): string | null {
  if (isEmpty(value)) return null
  if (typeof value !== 'string') fail(field)
  let text = value.normalize('NFC').replace(CONTROL_RE, '')
  text = multiline
    ? text.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n')
    : text.replace(/\s+/g, ' ')
  text = text.trim().slice(0, max).trim()
  return text || null
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase()
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw)
  if (email.length > LIMITS.email) return false
  const at = email.lastIndexOf('@')
  const local = email.slice(0, at)
  if (at < 1 || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false
  return EMAIL_RE.test(email)
}

const COMMON_EMAIL_DOMAINS = [
  'gmail.com',
  'googlemail.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'msn.com',
  'proton.me',
  'protonmail.com',
  'gmx.de',
  'gmx.net',
  'web.de',
  't-online.de',
  'libero.it',
  'hotmail.it',
  'yahoo.it',
  'virgilio.it',
  'orange.fr',
  'free.fr',
  'hotmail.fr',
  'yahoo.fr',
  'hotmail.co.uk',
  'yahoo.co.uk',
  'btinternet.com',
  'hotmail.de',
  'hotmail.es',
  'yahoo.es',
  'telenet.be',
  'ziggo.nl',
]

/** Optimal-string-alignment distance (Levenshtein + adjacent transpositions). */
function editDistance(a: string, b: string): number {
  const rows = a.length + 1
  const cols = b.length + 1
  const d = new Array<number>(rows * cols).fill(0)
  const at = (i: number, j: number) => d[i * cols + j] as number
  for (let i = 0; i < rows; i++) d[i * cols] = i
  for (let j = 0; j < cols; j++) d[j] = j
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, at(i - 2, j - 2) + 1)
      d[i * cols + j] = value
    }
  }
  return at(a.length, b.length)
}

/** Suggests a correction for an obvious typo in a popular email domain ("gmial.com" → "gmail.com"). */
export function suggestEmail(raw: string): string | null {
  const email = normalizeEmail(raw)
  const at = email.lastIndexOf('@')
  if (at < 1) return null
  const domain = email.slice(at + 1)
  if (domain.length < 4 || COMMON_EMAIL_DOMAINS.includes(domain)) return null
  const match = COMMON_EMAIL_DOMAINS.find((candidate) => editDistance(domain, candidate) === 1)
  return match ? `${email.slice(0, at)}@${match}` : null
}

function parseAttribution(value: unknown): Attribution {
  if (isEmpty(value)) return {}
  if (!isRecord(value)) fail('attribution')
  const out: Attribution = {}
  for (const key of UTM_KEYS) {
    const text = cleanText(value[key], ATTRIBUTION_VALUE_MAX, key)
    if (text) out[key] = text
  }
  if (!isEmpty(value.click_id_type)) {
    if (!(CLICK_ID_KEYS as readonly unknown[]).includes(value.click_id_type)) fail('click_id_type')
    out.click_id_type = value.click_id_type as ClickIdType
  }
  const host = optMatch(value.referrer_host, HOST_RE, 'referrer_host')
  if (host) out.referrer_host = host
  return out
}

function parsePath(value: unknown): string {
  if (typeof value !== 'string' || value.length > LIMITS.path || !PATH_RE.test(value)) fail('landing_path')
  return value
}

function parseAnswers(value: unknown): SurveyAnswers {
  if (!isRecord(value)) fail('answers')
  const problem = value.problem_signal
  if (!isEmpty(problem) && problem !== 'yes' && problem !== 'somewhat' && problem !== 'no') fail('problem_signal')
  return {
    problem_signal: isEmpty(problem) ? null : problem,
    scale_brand: optSlug(value.scale_brand, 'scale_brand'),
    scale_model: cleanText(value.scale_model, LIMITS.scaleModel, 'scale_model'),
    garmin_device: optSlug(value.garmin_device, 'garmin_device'),
    phone_os: optSlug(value.phone_os, 'phone_os'),
    country: optMatch(value.country, COUNTRY_RE, 'country'),
    workaround: optSlug(value.workaround, 'workaround'),
    measurements: slugList(value.measurements, 'measurements'),
    price_choice: optSlug(value.price_choice, 'price_choice'),
    price_amount_cents: optInt(value.price_amount_cents, 0, 1_000_000, 'price_amount_cents'),
    price_currency: optMatch(value.price_currency, CURRENCY_RE, 'price_currency'),
    price_position: optInt(value.price_position, 1, LIMITS.optionList, 'price_position'),
    price_order: slugList(value.price_order, 'price_order'),
  }
}

function guard<T>(parse: () => T): ParseResult<T> {
  try {
    return { ok: true, value: parse() }
  } catch (error) {
    if (error instanceof InvalidField) return { ok: false, error: `invalid_${error.message}` }
    throw error
  }
}

export function parseResponsePayload(raw: unknown): ParseResult<ResponsePayload> {
  return guard(() => {
    if (!isRecord(raw)) fail('body')
    const stage = raw.stage
    if (!(STAGES as readonly unknown[]).includes(stage)) fail('stage')
    const payload: ResponsePayload = {
      response_id: optMatch(raw.response_id, UUID_RE, 'response_id') ?? fail('response_id'),
      stage: stage as Stage,
      experiment_id: optMatch(raw.experiment_id, ID_RE, 'experiment_id') ?? fail('experiment_id'),
      variant: optMatch(raw.variant, ID_RE, 'variant'),
      cta_text: cleanText(raw.cta_text, LIMITS.ctaText, 'cta_text'),
      landing_path: parsePath(raw.landing_path),
      prefill_brand: optSlug(raw.prefill_brand, 'prefill_brand'),
      answers: parseAnswers(raw.answers),
      attribution: parseAttribution(raw.attribution),
      email: null,
      comment: null,
      contact_consent: false,
      consent_text_version: null,
      hp: null,
      elapsed_ms: null,
      turnstile_token: null,
    }
    const { answers } = payload
    if (payload.stage !== 'pricing') {
      if (!answers.scale_brand) fail('scale_brand')
      if (!answers.garmin_device) fail('garmin_device')
      if (!answers.phone_os) fail('phone_os')
    }
    if (payload.stage === 'pricing' && !answers.price_choice) fail('price_choice')
    if (payload.stage === 'signup') {
      if (typeof raw.email !== 'string' || !isValidEmail(raw.email)) fail('email')
      if (raw.contact_consent !== true) fail('contact_consent')
      payload.email = normalizeEmail(raw.email)
      payload.contact_consent = true
      payload.consent_text_version = optMatch(raw.consent_text_version, ID_RE, 'consent_text_version') ?? fail('consent_text_version')
      payload.comment = cleanText(raw.comment, LIMITS.comment, 'comment', true)
      payload.hp = typeof raw.hp === 'string' && raw.hp !== '' ? raw.hp.slice(0, LIMITS.honeypot) : null
      payload.elapsed_ms = optInt(raw.elapsed_ms, 0, Number.MAX_SAFE_INTEGER, 'elapsed_ms')
      if (!isEmpty(raw.turnstile_token)) {
        if (typeof raw.turnstile_token !== 'string' || raw.turnstile_token.length > LIMITS.turnstileToken) fail('turnstile_token')
        payload.turnstile_token = raw.turnstile_token
      }
    }
    return payload
  })
}

function parseParams(value: unknown): EventParams {
  if (isEmpty(value)) return {}
  if (!isRecord(value)) fail('params')
  const entries = Object.entries(value)
  if (entries.length > LIMITS.eventParams) fail('params')
  const params: EventParams = {}
  for (const [key, v] of entries) {
    if (!PARAM_KEY_RE.test(key)) fail('params')
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) params[key] = v
    else if (typeof v === 'string') params[key] = cleanText(v, LIMITS.eventParamValue, 'params') ?? ''
    else fail('params')
  }
  return params
}

export function parseEventPayload(raw: unknown): ParseResult<EventPayload> {
  return guard(() => {
    if (!isRecord(raw)) fail('body')
    if (!isTrackedEvent(raw.name)) fail('name')
    return {
      name: raw.name,
      pv_id: optMatch(raw.pv_id, UUID_RE, 'pv_id') ?? fail('pv_id'),
      experiment_id: optMatch(raw.experiment_id, ID_RE, 'experiment_id') ?? fail('experiment_id'),
      variant: optMatch(raw.variant, ID_RE, 'variant'),
      path: parsePath(raw.path),
      attribution: parseAttribution(raw.attribution),
      params: parseParams(raw.params),
    }
  })
}
