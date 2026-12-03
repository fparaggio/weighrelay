import { describe, expect, it } from 'vitest'
import { csvCell, toCsv } from '../src/csv'
import { experiment } from '../src/experiment.config'
import { buildPriceOrder, formatPrice, heroPrice } from '../src/pricing'
import { isValidEmail, parseEventPayload, parseResponsePayload, suggestEmail } from '../src/validation'

describe('email', () => {
  it.each(['anna@example.com', ' Anna.Rossi+garmin@Example.co.uk ', 'x@xn--bcher-kva.de'])('accepts %s', (e) =>
    expect(isValidEmail(e)).toBe(true),
  )
  it.each(['', 'anna', 'anna@', '@example.com', 'anna@example', 'an..na@example.com', '.anna@example.com', 'anna@exa_mple.com', 'a b@example.com'])(
    'rejects "%s"',
    (e) => expect(isValidEmail(e)).toBe(false),
  )
  it('suggests fixes only for one-character typos of popular domains', () => {
    expect(suggestEmail('anna@gmial.com')).toBe('anna@gmail.com')
    expect(suggestEmail('anna@hotmail.co')).toBe('anna@hotmail.com')
    expect(suggestEmail('anna@gmail.com')).toBeNull()
    expect(suggestEmail('anna@outlook.it')).toBeNull()
  })
})

describe('pricing', () => {
  it('shuffles only the paid options and keeps free / would-not-use last', () => {
    const others = experiment.pricing.otherOptions.map((o) => o.id)
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const order = buildPriceOrder(experiment.pricing)
      expect(order.slice(-others.length)).toEqual(others)
      expect([...order.slice(0, 3)].sort()).toEqual(['p1999', 'p499', 'p999'])
      seen.add(order.slice(0, 3).join(','))
    }
    expect(seen.size).toBeGreaterThan(1)
  })
  it('keeps configured order when randomization is off', () => {
    expect(buildPriceOrder({ ...experiment.pricing, randomizePaidOrder: false }).slice(0, 3)).toEqual(['p499', 'p999', 'p1999'])
  })
  it('formats prices for the hero anchor', () => {
    expect(heroPrice(experiment.pricing)).toBe('€9.99')
    expect(formatPrice(1000, 'EUR', 'en-IE')).toBe('€10')
  })
})

describe('csv', () => {
  it('quotes separators and neutralises spreadsheet formulas', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`)
    expect(csvCell('-2+3')).toBe("'-2+3")
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell(['weight', 'body_fat'])).toBe('"weight;body_fat"')
    expect(csvCell(-5)).toBe('-5')
    expect(csvCell(null)).toBe('')
    expect(toCsv(['a', 'b'], [{ a: 'x', b: 'line\nbreak' }])).toBe('\uFEFFa,b\r\nx,"line\nbreak"\r\n')
  })
})

const base = {
  response_id: '0b5c3f9e-3c1a-4d8e-9f00-1a2b3c4d5e6f',
  stage: 'compatibility',
  experiment_id: 'wr-2026-12-v1',
  variant: 'a',
  landing_path: '/sync/renpho/',
  answers: { scale_brand: 'renpho', garmin_device: 'fenix', phone_os: 'android', measurements: ['weight', 'weight'] },
  attribution: { utm_source: 'google', click_id_type: 'gclid' },
}

describe('parseResponsePayload', () => {
  it('accepts an omitted problem signal for older clients and validates explicit answers', () => {
    const absent = parseResponsePayload(base)
    expect(absent.ok && absent.value.answers.problem_signal).toBeNull()
    for (const problem_signal of ['yes', 'somewhat', 'no']) {
      const parsed = parseResponsePayload({ ...base, answers: { ...base.answers, problem_signal } })
      expect(parsed.ok && parsed.value.answers.problem_signal).toBe(problem_signal)
    }
    expect(parseResponsePayload({ ...base, answers: { ...base.answers, problem_signal: 'maybe' } }))
      .toEqual({ ok: false, error: 'invalid_problem_signal' })
  })
  it('accepts a compatibility snapshot and dedupes lists', () => {
    const r = parseResponsePayload(base)
    expect(r.ok && r.value.answers.measurements).toEqual(['weight'])
  })
  it('requires the device answers outside the pricing stage', () => {
    expect(parseResponsePayload({ ...base, answers: { scale_brand: 'renpho' } })).toEqual({ ok: false, error: 'invalid_garmin_device' })
    expect(parseResponsePayload({ ...base, stage: 'pricing', answers: { price_choice: 'p999' } }).ok).toBe(true)
  })
  it('requires a valid email and explicit consent for signups and normalises them', () => {
    const signup = { ...base, stage: 'signup', email: ' Anna@Example.com ', contact_consent: true, consent_text_version: 'c1' }
    const r = parseResponsePayload(signup)
    expect(r.ok && r.value.email).toBe('anna@example.com')
    expect(parseResponsePayload({ ...signup, contact_consent: 'yes' })).toEqual({ ok: false, error: 'invalid_contact_consent' })
    expect(parseResponsePayload({ ...signup, email: 'nope' })).toEqual({ ok: false, error: 'invalid_email' })
  })
  it('rejects malformed slugs and ids', () => {
    expect(parseResponsePayload({ ...base, answers: { ...base.answers, scale_brand: 'Renpho<script>' } }).ok).toBe(false)
    expect(parseResponsePayload({ ...base, response_id: 'abc' }).ok).toBe(false)
    expect(parseResponsePayload({ ...base, attribution: { click_id_type: 'evil' } }).ok).toBe(false)
  })
})

describe('parseEventPayload', () => {
  const event = { name: 'scroll_50', pv_id: base.response_id, experiment_id: 'wr-2026-12-v1', path: '/', params: { cta: 'primary' } }
  it('accepts whitelisted events only', () => {
    expect(parseEventPayload(event).ok).toBe(true)
    expect(parseEventPayload({ ...event, name: 'purchase' })).toEqual({ ok: false, error: 'invalid_name' })
  })
  it('rejects nested or oversized params', () => {
    expect(parseEventPayload({ ...event, params: { a: { b: 1 } } }).ok).toBe(false)
    expect(parseEventPayload({ ...event, params: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`k${i}`, i])) }).ok).toBe(false)
  })
})
