import { describe, expect, it } from 'vitest'
import { call, env, payload, post, row, signup } from './helpers'

describe('routing and CORS', () => {
  it('serves health, a disallow-all robots.txt and noindex headers', async () => {
    const health = await call(new Request('https://api.weighrelay.test/v1/health'))
    expect(health.status).toBe(200)
    expect(health.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
    const robots = await call(new Request('https://api.weighrelay.test/robots.txt'))
    expect(await robots.text()).toContain('Disallow: /')
    expect((await call(new Request('https://api.weighrelay.test/v1/nope'))).status).toBe(404)
  })

  it('only accepts submissions from allowed origins', async () => {
    expect((await call(post('/v1/responses', payload('compatibility'), { origin: null }))).status).toBe(403)
    const evil = await call(post('/v1/responses', payload('compatibility'), { origin: 'https://evil.example' }))
    expect(evil.status).toBe(403)
    expect(evil.headers.get('Access-Control-Allow-Origin')).toBeNull()

    const preflight = await call(
      new Request('https://api.weighrelay.test/v1/responses', { method: 'OPTIONS', headers: { Origin: 'https://weighrelay.com' } }),
    )
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('https://weighrelay.com')
  })

  it('rejects invalid and oversized payloads with CORS headers so the page can show the error', async () => {
    const invalid = await call(post('/v1/responses', payload('compatibility', { answers: { scale_brand: 'renpho' } })))
    expect(invalid.status).toBe(400)
    expect(await invalid.json()).toEqual({ ok: false, error: 'invalid_garmin_device' })
    expect(invalid.headers.get('Access-Control-Allow-Origin')).toBe('https://weighrelay.com')

    const huge = await call(post('/v1/responses', payload('signup', { comment: 'x'.repeat(9000) })))
    expect(huge.status).toBe(413)
  })

  it('rate-limits submissions per client', async () => {
    const ip = '203.0.113.99'
    const statuses: number[] = []
    for (let i = 0; i < 61; i++) statuses.push((await call(post('/v1/responses', payload('compatibility'), { ip }))).status)
    expect(statuses.slice(0, 60).every((s) => s === 200)).toBe(true)
    expect(statuses[60]).toBe(429)
  })
})

describe('POST /v1/responses', () => {
  it('upserts partial answers by response id and keeps first-touch attribution', async () => {
    const first = payload('compatibility', { answers: { ...payload('compatibility').answers, problem_signal: 'somewhat' } })
    expect(await (await call(post('/v1/responses', first))).json()).toEqual({ ok: true })

    const priced = {
      ...first,
      stage: 'pricing',
      attribution: { utm_source: 'reddit', utm_medium: 'social' },
      answers: { ...first.answers, price_choice: 'p999', price_amount_cents: 999, price_currency: 'EUR', price_position: 2, price_order: ['p499', 'p999', 'p1999', 'free_only', 'would_not_use'] },
    }
    await call(post('/v1/responses', priced))

    const saved = await row(first.response_id)
    expect(saved).toMatchObject({
      status: 'anonymous',
      last_stage: 'pricing',
      problem_signal: 'somewhat',
      scale_brand: 'renpho',
      garmin_device: 'forerunner',
      phone_os: 'android',
      measurements: '["weight","body_fat"]',
      price_choice: 'p999',
      price_position: 2,
      channel: 'google_ads',
      utm_source: 'google',
      click_id_type: 'gclid',
      geo_country: 'IT',
      device_class: 'mobile',
      accept_language: 'it-IT',
      landing_path: '/sync/renpho/',
    })
  })

  it('stores a signup with a normalised email and explicit consent', async () => {
    const body = signup('  Mario.Rossi@Example.COM ')
    expect(await (await call(post('/v1/responses', body))).json()).toEqual({ ok: true })
    expect(await row(body.response_id)).toMatchObject({
      status: 'signup',
      email: 'mario.rossi@example.com',
      contact_consent: 1,
      consent_text_version: 'c1',
      signup_count: 1,
    })
  })

  it('merges a repeat signup into the existing row instead of creating a duplicate', async () => {
    const original = signup('repeat@example.com')
    await call(post('/v1/responses', original))
    const again = signup('Repeat@example.com', {
      answers: { ...original.answers, problem_signal: 'yes', garmin_device: 'fenix', price_choice: 'p1999', price_amount_cents: 1999, price_currency: 'EUR' },
      comment: 'Second visit',
    })
    expect(await (await call(post('/v1/responses', again))).json()).toEqual({ ok: true })

    expect(await row(original.response_id)).toMatchObject({
      status: 'signup',
      signup_count: 2,
      problem_signal: 'yes',
      garmin_device: 'fenix',
      price_choice: 'p1999',
      comment: 'Second visit',
    })
    expect(await row(again.response_id)).toMatchObject({ status: 'merged', email: null, merged_into: original.response_id })
    const { count } = (await env.DB.prepare("SELECT COUNT(*) AS count FROM responses WHERE email = 'repeat@example.com'").first<{ count: number }>())!
    expect(count).toBe(1)

    // Double-submitting from the same page view is idempotent.
    await call(post('/v1/responses', original))
    expect(await row(original.response_id)).toMatchObject({ signup_count: 2 })
  })

  it('silently stores honeypot and too-fast submissions as spam', async () => {
    const bot = signup('bot@example.com', { hp: 'Acme Inc' })
    const fast = signup('fast@example.com', { elapsed_ms: 900 })
    for (const body of [bot, fast]) expect(await (await call(post('/v1/responses', body))).json()).toEqual({ ok: true })
    expect(await row(bot.response_id)).toMatchObject({ status: 'spam', spam_flags: 'honeypot' })
    expect(await row(fast.response_id)).toMatchObject({ status: 'spam', spam_flags: 'too_fast' })
  })

  it('requires a Turnstile token when Turnstile is configured', async () => {
    const res = await call(post('/v1/responses', signup('human@example.com')), { TURNSTILE_SECRET_KEY: 'secret' })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ ok: false, error: 'verification_failed' })
  })
})
