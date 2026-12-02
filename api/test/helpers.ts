import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import worker from '../src/index'
import type { Env } from '../src/env'
import { TEST_ADMIN, TEST_ORIGIN } from './constants'

export { env }

let ipCounter = 0
/** A fresh client IP, so rate-limit buckets don't leak between tests. */
export const freshIp = () => `198.51.100.${++ipCounter}`

export async function call(request: Request, overrides: Partial<Env> = {}): Promise<Response> {
  const ctx = createExecutionContext()
  const response = await worker.fetch(request as Request<unknown, IncomingRequestCfProperties>, { ...env, ...overrides }, ctx)
  await waitOnExecutionContext(ctx)
  return response
}

interface PostOptions {
  origin?: string | null
  ip?: string
  contentType?: string
  headers?: Record<string, string>
}

export function post(path: string, body: unknown, options: PostOptions = {}): Request {
  const headers: Record<string, string> = {
    'Content-Type': options.contentType ?? 'application/json',
    'CF-Connecting-IP': options.ip ?? freshIp(),
    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148',
    'Accept-Language': 'it-IT,it;q=0.9,en;q=0.8',
    'CF-IPCountry': 'IT',
    ...options.headers,
  }
  if (options.origin !== null) headers.Origin = options.origin ?? TEST_ORIGIN
  return new Request(`https://api.weighrelay.test${path}`, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

export function adminGet(path: string, credentials: string | null = `${TEST_ADMIN.user}:${TEST_ADMIN.password}`, ip = '192.0.2.10') {
  const headers: Record<string, string> = { 'CF-Connecting-IP': ip }
  if (credentials !== null) headers.Authorization = `Basic ${btoa(credentials)}`
  return new Request(`https://api.weighrelay.test${path}`, { headers })
}

export const answers = (overrides: Record<string, unknown> = {}) => ({
  scale_brand: 'renpho',
  scale_model: 'Elis 1',
  garmin_device: 'forerunner',
  phone_os: 'android',
  country: 'IT',
  workaround: 'manual_entry',
  measurements: ['weight', 'body_fat'],
  price_choice: null,
  price_order: [],
  ...overrides,
})

export function payload(stage: 'compatibility' | 'pricing' | 'signup', overrides: Record<string, unknown> = {}) {
  return {
    response_id: crypto.randomUUID(),
    stage,
    experiment_id: 'wr-test',
    variant: 'a',
    cta_text: 'Get early access — €9.99 one-time',
    landing_path: '/sync/renpho/',
    prefill_brand: 'renpho',
    answers: answers(),
    attribution: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'renpho-garmin', click_id_type: 'gclid' },
    ...overrides,
  }
}

export function signup(email: string, overrides: Record<string, unknown> = {}) {
  return payload('signup', {
    email,
    contact_consent: true,
    consent_text_version: 'c1',
    comment: null,
    hp: '',
    elapsed_ms: 25_000,
    ...overrides,
  })
}

export async function row(id: string) {
  return env.DB.prepare('SELECT * FROM responses WHERE id = ?1').bind(id).first<Record<string, unknown>>()
}
