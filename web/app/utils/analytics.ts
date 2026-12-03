/**
 * Client-side tracking. Everything here is kept in memory only: attribution, the page-view id and
 * the response id are lost on reload by design, and nothing is written to cookies/localStorage
 * (apart from the consent choice itself, see useConsent).
 *
 * Destinations:
 *  1. First-party cookieless counter (POST /v1/events via sendBeacon), configurable with
 *     NUXT_PUBLIC_FIRST_PARTY_ANALYTICS = consent | off.
 *  2. Google Analytics 4: only after analytics consent and when NUXT_PUBLIC_GA4_ID is set.
 *  3. Google Ads conversions: only after advertising consent and when NUXT_PUBLIC_GADS_ID is set.
 *  4. Meta Pixel (Lead on signup): only after advertising consent and when NUXT_PUBLIC_META_PIXEL_ID is set.
 */
import { captureAttribution, experiment, type Attribution, type EventParams, type TrackedEvent } from '@weighrelay/shared'

type Gtag = (...args: unknown[]) => void
interface Fbq {
  (...args: unknown[]): void
  callMethod?: (...args: unknown[]) => void
  queue: unknown[]
  push: Fbq
  loaded: boolean
  version: string
}

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: Gtag
    fbq?: Fbq
    _fbq?: Fbq
  }
}

export interface AnalyticsSettings {
  apiBase: string
  ga4Id: string
  gadsId: string
  gadsSignupLabel: string
  gadsPriceLabel: string
  metaPixelId: string
  firstPartyAnalytics: string
}

export interface ConsentChoice {
  analytics: boolean
  ads: boolean
}

const state = {
  settings: null as AnalyticsSettings | null,
  attribution: {} as Attribution,
  landingHref: '',
  landingPath: '/',
  referrer: '',
  pvId: '',
  responseId: '',
  firedThisPage: new Set<string>(),
  consent: { analytics: false, ads: false } as ConsentChoice,
  gtagReady: false,
  ga4Configured: false,
  adsConfigured: false,
  metaLoaded: false,
  ga4LandingSent: false,
  priceConversionSent: false,
  pageViews: 0,
  firstPartyPageSent: false,
}

export function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function initAnalytics(settings: AnalyticsSettings): void {
  state.settings = settings
  state.landingHref = window.location.href
  state.landingPath = window.location.pathname
  state.referrer = document.referrer
  state.attribution = captureAttribution(window.location.href, document.referrer)
  state.responseId = uuid()
  startPageView()
}

export const getAttribution = (): Attribution => state.attribution
export const getLandingPath = (): string => state.landingPath
/** One survey response per page load; reused across client-side navigation. */
export const getResponseId = (): string => state.responseId
export const getConsent = (): ConsentChoice => state.consent

export function startPageView(): void {
  state.pvId = uuid()
  state.firedThisPage.clear()
  state.firstPartyPageSent = false
}

function beacon(name: TrackedEvent, params: EventParams): void {
  const s = state.settings
  if (!s || s.firstPartyAnalytics !== 'consent' || !state.consent.analytics) return
  if (name === 'page_view') {
    if (state.firstPartyPageSent) return
    state.firstPartyPageSent = true
  }
  const body = JSON.stringify({
    name,
    pv_id: state.pvId,
    experiment_id: experiment.experimentId,
    variant: experiment.variant,
    path: window.location.pathname,
    attribution: state.attribution,
    params,
  })
  const url = `${s.apiBase}/v1/events`
  try {
    if (navigator.sendBeacon?.(url, body)) return
  } catch (error) {
    console.warn('Analytics beacon unavailable; trying fetch.', error)
  }
  fetch(url, { method: 'POST', body, keepalive: true, mode: 'no-cors', credentials: 'omit' })
    .catch((error: unknown) => console.warn('Analytics event could not be sent.', error))
}

function adsConversion(label: string): boolean {
  const s = state.settings
  if (!s?.gadsId || !label || !state.adsConfigured || !window.gtag) return false
  window.gtag('event', 'conversion', { send_to: `${s.gadsId}/${label}` })
  return true
}

export function track(name: TrackedEvent, params: EventParams = {}): void {
  if (!state.settings) return
  beacon(name, params)
  // The consent choice itself is only counted first-party.
  if (name === 'consent_choice') return
  const s = state.settings
  if (state.consent.analytics && state.ga4Configured && name !== 'page_view') {
    window.gtag?.('event', name, { ...params, send_to: s.ga4Id })
  }
  if (!state.consent.ads) return
  if (name === 'email_signup') {
    adsConversion(s.gadsSignupLabel)
    if (state.metaLoaded) window.fbq?.('track', 'Lead')
  }
  if (name === 'pricing_response_saved' && !state.priceConversionSent) {
    state.priceConversionSent = adsConversion(s.gadsPriceLabel)
  }
}

/** Fires an event at most once per page view (section views, scroll depth, form starts). */
export function trackOncePerPage(name: TrackedEvent, params: EventParams = {}): boolean {
  const advertisingEvent = name === 'email_signup' || name === 'pricing_response_saved'
  if (!state.consent.analytics && !(advertisingEvent && state.consent.ads)) return false
  if (state.firedThisPage.has(name)) return true
  state.firedThisPage.add(name)
  track(name, params)
  return true
}

function ga4PageView(): void {
  if (!state.consent.analytics || !state.ga4Configured || !state.settings) return
  // The first GA4 page view carries the landing URL (with UTMs/gclid) and the original referrer,
  // even when consent was given after the visitor had already moved on, so attribution survives.
  const first = !state.ga4LandingSent
  state.ga4LandingSent = true
  window.gtag?.('event', 'page_view', {
    send_to: state.settings.ga4Id,
    page_location: first ? state.landingHref : window.location.href,
    page_referrer: first ? state.referrer : undefined,
    page_title: document.title,
  })
}

export function trackPageView(): void {
  state.pageViews += 1
  track('page_view', { title: document.title.slice(0, 100) })
  ga4PageView()
  // The pixel sends its own PageView when it loads; later client-side navigations are sent here.
  if (state.metaLoaded && state.consent.ads && state.pageViews > 1) window.fbq?.('track', 'PageView')
}

function loadScript(src: string): void {
  const script = document.createElement('script')
  script.async = true
  script.src = src
  document.head.appendChild(script)
}

function ensureGtag(): Gtag {
  if (!state.gtagReady) {
    window.dataLayer = window.dataLayer || []
    window.gtag = function gtag() {
      // gtag.js requires the `arguments` object itself, not an array.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments)
    }
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    })
    window.gtag('js', new Date())
    const firstId = state.consent.analytics && state.settings!.ga4Id ? state.settings!.ga4Id : state.settings!.gadsId
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(firstId)}`)
    state.gtagReady = true
  }
  return window.gtag!
}

function loadMetaPixel(id: string): void {
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue.push(args)
  } as Fbq
  fbq.queue = []
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  window.fbq = fbq
  window._fbq = fbq
  loadScript('https://connect.facebook.net/en_US/fbevents.js')
  fbq('init', id)
  fbq('track', 'PageView')
  state.metaLoaded = true
}

/** Loads/updates third-party tags for the granted categories. Never called before a choice is made. */
export function applyConsent(choice: ConsentChoice): void {
  const s = state.settings
  if (!s) return
  state.consent = { ...choice }
  const useGa4 = choice.analytics && Boolean(s.ga4Id)
  const useAds = choice.ads && Boolean(s.gadsId)
  if (useGa4 || useAds) {
    const gtag = ensureGtag()
    gtag('consent', 'update', {
      analytics_storage: choice.analytics ? 'granted' : 'denied',
      ad_storage: choice.ads ? 'granted' : 'denied',
      ad_user_data: choice.ads ? 'granted' : 'denied',
      ad_personalization: choice.ads ? 'granted' : 'denied',
    })
    if (useGa4 && !state.ga4Configured) {
      gtag('config', s.ga4Id, { send_page_view: false })
      state.ga4Configured = true
      // A stored choice is applied before the first page view, which then reports to GA4 itself.
      if (state.pageViews > 0) ga4PageView()
    }
    if (useAds && !state.adsConfigured) {
      gtag('config', s.gadsId, { page_location: state.landingHref })
      state.adsConfigured = true
    }
  }
  if (choice.ads && s.metaPixelId && !state.metaLoaded) loadMetaPixel(s.metaPixelId)
  if (choice.analytics && state.pageViews > 0) beacon('page_view', { title: document.title.slice(0, 100) })
}

/** Removes cookies set by Google/Meta tags after consent is withdrawn (the page is then reloaded). */
export function clearTrackingCookies(): void {
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0]?.trim() ?? '')
    .filter((n) => /^(_ga|_gid|_gat|_gcl_|_fbp|_fbc)/.test(n))
  const parts = window.location.hostname.split('.')
  const domains = [''] as string[]
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join('.')}`)
  for (const name of names) {
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain}`
  }
}
