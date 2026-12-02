import { describe, expect, it } from 'vitest'
import { captureAttribution, classifyChannel } from '../src/attribution'

const channelFor = (query: string, referrer = '') =>
  classifyChannel(captureAttribution(`https://weighrelay.com/${query}`, referrer))

describe('captureAttribution', () => {
  it('reads UTMs, keeps only the click id type and drops self-referrals', () => {
    const a = captureAttribution(
      'https://weighrelay.com/sync/renpho/?utm_source=google&utm_medium=cpc&utm_campaign=%20renpho%20&gclid=Cj0KCQ&fbclid=x',
      'https://weighrelay.com/privacy/',
    )
    expect(a).toEqual({ utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'renpho', click_id_type: 'gclid' })
  })

  it('stores the external referrer host without www', () => {
    expect(captureAttribution('https://weighrelay.com/', 'https://www.reddit.com/r/Garmin/comments/abc').referrer_host).toBe(
      'reddit.com',
    )
  })
})

describe('classifyChannel', () => {
  it.each([
    ['?gclid=abc', '', 'google_ads'],
    ['?gbraid=abc', '', 'google_ads'],
    ['?utm_source=google&utm_medium=cpc', '', 'google_ads'],
    ['?utm_source=reddit&utm_medium=cpc', '', 'reddit_ads'],
    ['?rdt_cid=123', '', 'reddit_ads'],
    ['?utm_source=reddit&utm_medium=social', '', 'reddit'],
    ['', 'https://old.reddit.com/r/Garmin/', 'reddit'],
    ['', 'https://www.google.com/', 'organic_search'],
    ['', 'https://duckduckgo.com/', 'organic_search'],
    ['?utm_source=facebook&utm_medium=paid_social', '', 'other_paid'],
    ['?msclkid=1', 'https://www.bing.com/', 'other_paid'],
    ['?fbclid=1', 'https://l.facebook.com/', 'social'],
    ['?utm_source=newsletter&utm_medium=email', '', 'email'],
    ['?utm_source=forum', '', 'other'],
    ['', 'https://forums.garmin.com/', 'referral'],
    ['', '', 'direct'],
  ])('%s with referrer "%s" → %s', (query, referrer, expected) => {
    expect(channelFor(query, referrer)).toBe(expected)
  })
})
