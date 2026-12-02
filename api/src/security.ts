import type { Env } from './env'
import { text } from './http'

const encoder = new TextEncoder()
let isolateSalt: string | undefined

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Pseudonymous, daily-rotating client key for rate limiting: HMAC(day | IP). Only stored in
 * `rate_limits`, which is purged as windows expire. Without IP_HASH_SALT a random per-isolate
 * salt is used (works, but limits then reset whenever the isolate is recycled).
 */
export async function clientKey(request: Request, env: Env, now = Date.now()): Promise<string> {
  isolateSalt ??= crypto.randomUUID()
  const secret = env.IP_HASH_SALT || isolateSalt
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
  const day = new Date(now).toISOString().slice(0, 10)
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(`${day}|${ip}`))).slice(0, 32)
}

export interface RateLimit {
  bucket: string
  limit: number
  windowSeconds: number
}

export const LIMITS = {
  responses: { bucket: 'responses', limit: 60, windowSeconds: 600 },
  events: { bucket: 'events', limit: 600, windowSeconds: 600 },
  adminFailures: { bucket: 'admin_fail', limit: 10, windowSeconds: 900 },
} satisfies Record<string, RateLimit>

function bucketKey(rule: RateLimit, client: string, now: number) {
  const windowStart = Math.floor(now / 1000 / rule.windowSeconds) * rule.windowSeconds
  return { key: `${rule.bucket}:${client}:${windowStart}`, expiresAt: windowStart + rule.windowSeconds }
}

/** Counts one hit in the current fixed window; returns false once the limit is exceeded. */
export async function hit(db: D1Database, rule: RateLimit, client: string, now = Date.now()): Promise<boolean> {
  const { key, expiresAt } = bucketKey(rule, client, now)
  const row = await db
    .prepare(
      'INSERT INTO rate_limits (key, count, expires_at) VALUES (?1, 1, ?2) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count',
    )
    .bind(key, expiresAt)
    .first<{ count: number }>()
  return (row?.count ?? 1) <= rule.limit
}

export async function isBlocked(db: D1Database, rule: RateLimit, client: string, now = Date.now()): Promise<boolean> {
  const row = await db
    .prepare('SELECT count FROM rate_limits WHERE key = ?1')
    .bind(bucketKey(rule, client, now).key)
    .first<{ count: number }>()
  return (row?.count ?? 0) >= rule.limit
}

export function purgeRateLimits(db: D1Database, now = Date.now()): Promise<D1Result> {
  return db.prepare('DELETE FROM rate_limits WHERE expires_at < ?1').bind(Math.floor(now / 1000)).run()
}

async function sha256(value: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest('SHA-256', encoder.encode(value))
}

function decodeBasic(header: string | null): string | null {
  if (!header?.startsWith('Basic ')) return null
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(header.slice(6).trim()), (c) => c.charCodeAt(0)))
  } catch {
    return null
  }
}

export const MIN_ADMIN_PASSWORD_LENGTH = 12

/** Returns null when the request carries valid admin credentials, otherwise the response to send. */
export async function requireAdmin(request: Request, env: Env, client: string): Promise<Response | null> {
  if (!env.ADMIN_USER || !env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < MIN_ADMIN_PASSWORD_LENGTH) {
    return text('Admin access is not configured.', 503)
  }
  if (await isBlocked(env.DB, LIMITS.adminFailures, client)) {
    return text('Too many failed attempts. Try again later.', 429, { 'Retry-After': String(LIMITS.adminFailures.windowSeconds) })
  }
  const supplied = decodeBasic(request.headers.get('Authorization'))
  const [a, b] = await Promise.all([sha256(supplied ?? ''), sha256(`${env.ADMIN_USER}:${env.ADMIN_PASSWORD}`)])
  if (supplied !== null && crypto.subtle.timingSafeEqual(a, b)) return null
  await hit(env.DB, LIMITS.adminFailures, client)
  return text('Authentication required.', 401, { 'WWW-Authenticate': 'Basic realm="WeighRelay admin", charset="UTF-8"' })
}

export async function verifyTurnstile(secret: string, token: string | null, ip: string | null): Promise<boolean> {
  if (!token) return false
  const body = new FormData()
  body.append('secret', secret)
  body.append('response', token)
  if (ip) body.append('remoteip', ip)
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })
    if (!res.ok) return false
    const data = await res.json<{ success?: boolean }>()
    return data.success === true
  } catch {
    return false
  }
}

export interface RequestMeta {
  geoCountry: string | null
  deviceClass: string
  acceptLanguage: string | null
}

export function deviceClass(userAgent: string | null): string {
  const ua = userAgent ?? ''
  if (!ua || /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|httpclient/i.test(ua)) return 'bot'
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return 'tablet'
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return 'mobile'
  return 'desktop'
}

export function requestMeta(request: Request): RequestMeta {
  const cfCountry = (request.cf as { country?: unknown } | undefined)?.country
  const country = typeof cfCountry === 'string' ? cfCountry : request.headers.get('CF-IPCountry')
  const language = request.headers.get('Accept-Language')?.split(',')[0]?.split(';')[0]?.trim() ?? ''
  return {
    geoCountry: country && /^[A-Z][A-Z0-9]$/.test(country) ? country : null,
    deviceClass: deviceClass(request.headers.get('User-Agent')),
    acceptLanguage: /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8}){0,3}$/.test(language) ? language : null,
  }
}
