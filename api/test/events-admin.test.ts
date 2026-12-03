import { createExecutionContext, createScheduledController, waitOnExecutionContext } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import worker from '../src/index'
import { adminGet, call, env, payload, post, signup } from './helpers'

const event = (overrides: Record<string, unknown> = {}) => ({
  name: 'hero_cta_click',
  pv_id: crypto.randomUUID(),
  experiment_id: 'wr-test',
  variant: 'a',
  path: '/',
  attribution: { utm_source: 'reddit', utm_medium: 'cpc' },
  params: { cta: 'primary' },
  ...overrides,
})

describe('POST /v1/events', () => {
  it('accepts sendBeacon text/plain bodies and stores whitelisted events cookielessly', async () => {
    const body = event()
    const res = await call(post('/v1/events', body, { contentType: 'text/plain;charset=UTF-8' }))
    expect(res.status).toBe(204)
    expect(res.headers.get('Set-Cookie')).toBeNull()
    const saved = await env.DB.prepare('SELECT * FROM events WHERE pv_id = ?1').bind(body.pv_id).first()
    expect(saved).toMatchObject({ name: 'hero_cta_click', channel: 'reddit_ads', geo_country: 'IT', params: '{"cta":"primary"}' })
  })

  it('rejects unknown event names', async () => {
    const res = await call(post('/v1/events', event({ name: 'purchase' })))
    expect(res.status).toBe(400)
  })
})

describe('admin CSV export', () => {
  it('requires credentials and locks out repeated failures', async () => {
    const anonymous = await call(adminGet('/v1/admin/responses.csv', null, '192.0.2.50'))
    expect(anonymous.status).toBe(401)
    expect(anonymous.headers.get('WWW-Authenticate')).toContain('Basic')

    const statuses: number[] = []
    for (let i = 0; i < 11; i++) statuses.push((await call(adminGet('/v1/admin/responses.csv', 'admin:wrong', '192.0.2.51'))).status)
    expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true)
    expect(statuses[10]).toBe(429)
  })

  it('fails closed when no strong admin password is configured', async () => {
    const res = await call(adminGet('/v1/admin/responses.csv', 'admin:short'), { ADMIN_PASSWORD: 'short' })
    expect(res.status).toBe(503)
  })

  it('exports signups as a spreadsheet-safe CSV', async () => {
    const body = signup('csv@example.com', {
      answers: { ...payload('signup').answers, scale_model: '=HYPERLINK("http://evil")', price_choice: 'p999', price_amount_cents: 999, price_currency: 'EUR' },
      comment: 'Line one, with comma',
    })
    await call(post('/v1/responses', body))
    await call(post('/v1/responses', signup('spam@example.com', { hp: 'x' })))

    const res = await call(adminGet('/v1/admin/responses.csv'))
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toContain('text/csv')
    expect(res.headers.get('Cache-Control')).toContain('no-store')
    expect(res.headers.get('Content-Disposition')).toMatch(/attachment; filename="weighrelay-responses-signups-/)
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]) // UTF-8 BOM so Excel opens it as UTF-8
    const csv = new TextDecoder().decode(bytes)
    const [header, ...lines] = csv.trim().split('\r\n')
    expect(header).toContain('email,contact_consent')
    const line = lines.find((l) => l.includes('csv@example.com'))
    expect(line).toContain(`"'=HYPERLINK(""http://evil"")"`)
    expect(line).toContain('"weight;body_fat"')
    expect(line).toContain('"Line one, with comma"')
    expect(line).toContain('google_ads')
    expect(csv).not.toContain('spam@example.com')

    const spam = await (await call(adminGet('/v1/admin/responses.csv?include=spam'))).text()
    expect(spam).toContain('spam@example.com')
  })

  it('exports daily event counts and a summary of answers', async () => {
    const pv = crypto.randomUUID()
    for (const name of ['page_view', 'scroll_50', 'email_signup']) await call(post('/v1/events', event({ name, pv_id: pv })))
    const daily = await (await call(adminGet('/v1/admin/events.csv'))).text()
    expect(daily).toContain('day,name,channel,geo_country,page_path,events,page_views')
    expect(daily).toMatch(/\d{4}-\d{2}-\d{2},page_view,reddit_ads,IT,\/,\d+,\d+/)

    await call(post('/v1/responses', payload('compatibility', { answers: { ...payload('compatibility').answers, problem_signal: 'yes', scale_brand: 'xiaomi' } })))
    const summary = await (await call(adminGet('/v1/admin/summary.csv'))).text()
    expect(summary).toContain('section,value,count,signups')
    expect(summary).toMatch(/funnel_page_views,page_view,\d+/)
    expect(summary).toMatch(/scale_brand,xiaomi,\d+,\d+/)
    expect(summary).toMatch(/problem_signal,yes,\d+,\d+/)
    expect(summary).toMatch(/measurements,weight,\d+,\d+/)
    expect((await call(adminGet('/v1/admin/events.csv?since=yesterday'))).status).toBe(400)
  })
})

describe('scheduled cleanup', () => {
  it('purges expired rate-limit buckets', async () => {
    await env.DB.prepare('INSERT INTO rate_limits (key, count, expires_at) VALUES (?1, 1, 1)').bind('old:bucket:0').run()
    const ctx = createExecutionContext()
    await worker.scheduled(createScheduledController(), env, ctx)
    await waitOnExecutionContext(ctx)
    expect(await env.DB.prepare("SELECT key FROM rate_limits WHERE key = 'old:bucket:0'").first()).toBeNull()
  })
})
