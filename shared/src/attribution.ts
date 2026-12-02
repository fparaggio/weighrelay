export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const
export type UtmKey = (typeof UTM_KEYS)[number]

/** In priority order: the first one present in the landing URL wins. */
export const CLICK_ID_KEYS = ['gclid', 'gbraid', 'wbraid', 'rdt_cid', 'msclkid', 'fbclid', 'ttclid'] as const
export type ClickIdType = (typeof CLICK_ID_KEYS)[number]

export const CHANNELS = [
  'google_ads',
  'reddit_ads',
  'reddit',
  'organic_search',
  'social',
  'email',
  'referral',
  'other_paid',
  'other',
  'direct',
] as const
export type Channel = (typeof CHANNELS)[number]

/**
 * Attribution captured once per page load. Only the *type* of ad click id is kept, never its
 * value (data minimisation: the value is not needed to tell paid traffic apart).
 */
export type Attribution = Partial<Record<UtmKey, string>> & {
  click_id_type?: ClickIdType
  referrer_host?: string
}

export const ATTRIBUTION_VALUE_MAX = 150

const PAID_MEDIUMS = new Set([
  'cpc',
  'ppc',
  'paid',
  'paidsearch',
  'paid_search',
  'paid-search',
  'sem',
  'cpm',
  'cpv',
  'display',
  'paid_social',
  'paid-social',
  'paidsocial',
  'ads',
  'ad',
])
const GOOGLE_SOURCES = new Set(['google', 'adwords', 'googleads', 'google_ads', 'google-ads'])
const SEARCH_HOSTS = [
  /(^|\.)google\.[a-z.]+$/,
  /(^|\.)bing\.com$/,
  /(^|\.)duckduckgo\.com$/,
  /(^|\.)yahoo\.[a-z.]+$/,
  /(^|\.)ecosia\.org$/,
  /(^|\.)qwant\.com$/,
  /(^|\.)startpage\.com$/,
  /(^|\.)search\.brave\.com$/,
  /(^|\.)yandex\.[a-z.]+$/,
  /(^|\.)baidu\.com$/,
]
const REDDIT_HOST = /(^|\.)(reddit\.com|redd\.it)$/
const SOCIAL_HOST =
  /(^|\.)(facebook\.com|fb\.com|instagram\.com|t\.co|twitter\.com|x\.com|linkedin\.com|lnkd\.in|youtube\.com|youtu\.be|tiktok\.com|threads\.net|threads\.com|bsky\.app|pinterest\.[a-z.]+|whatsapp\.com|t\.me)$/

export function hostOf(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '')
    return host || undefined
  } catch {
    return undefined
  }
}

/** Reads UTMs, ad click id type and external referrer host from the landing URL. */
export function captureAttribution(href: string, referrer: string | null | undefined): Attribution {
  const url = new URL(href)
  const attribution: Attribution = {}
  for (const key of UTM_KEYS) {
    const value = url.searchParams.get(key)?.trim()
    if (value) attribution[key] = value.slice(0, ATTRIBUTION_VALUE_MAX)
  }
  const clickId = CLICK_ID_KEYS.find((key) => url.searchParams.get(key))
  if (clickId) attribution.click_id_type = clickId
  const refHost = hostOf(referrer)
  const selfHost = url.hostname.toLowerCase().replace(/^www\./, '')
  if (refHost && refHost !== selfHost) attribution.referrer_host = refHost
  return attribution
}

export function classifyChannel(a: Attribution): Channel {
  const source = (a.utm_source ?? '').toLowerCase()
  const medium = (a.utm_medium ?? '').toLowerCase()
  const ref = a.referrer_host ?? ''
  const paidMedium = PAID_MEDIUMS.has(medium)

  if (a.click_id_type === 'gclid' || a.click_id_type === 'gbraid' || a.click_id_type === 'wbraid') return 'google_ads'
  if (GOOGLE_SOURCES.has(source) && paidMedium) return 'google_ads'

  const redditSource = source.includes('reddit')
  if (a.click_id_type === 'rdt_cid' || (redditSource && paidMedium)) return 'reddit_ads'
  if (redditSource || REDDIT_HOST.test(ref)) return 'reddit'

  if (paidMedium || a.click_id_type === 'msclkid' || a.click_id_type === 'ttclid') return 'other_paid'
  if (medium === 'email' || medium === 'newsletter') return 'email'
  if (medium === 'organic') return 'organic_search'
  if (medium === 'social' || medium === 'social_media' || medium === 'social-media') return 'social'
  if (source || medium || a.utm_campaign) return 'other'

  if (a.click_id_type === 'fbclid' || SOCIAL_HOST.test(ref)) return 'social'
  if (ref && SEARCH_HOSTS.some((re) => re.test(ref))) return 'organic_search'
  if (ref) return 'referral'
  return 'direct'
}
