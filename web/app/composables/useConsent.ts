import { experiment } from '@weighrelay/shared'
import { applyConsent, clearTrackingCookies, track, type ConsentChoice } from '~/utils/analytics'

const STORAGE_KEY = 'wr_consent'

interface StoredConsent extends ConsentChoice {
  v: number
  ts: string
}

function readStored(): ConsentChoice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredConsent>
    if (parsed.v !== experiment.consent.version) return null
    return { analytics: parsed.analytics === true, ads: parsed.ads === true }
  } catch {
    return null
  }
}

function writeStored(choice: ConsentChoice): void {
  try {
    const value: StoredConsent = { v: experiment.consent.version, ...choice, ts: new Date().toISOString() }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Storage unavailable (private mode): the choice applies to this page view only.
  }
}

function listServices(names: string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

export function useConsent() {
  const config = useRuntimeConfig().public
  const choice = useState<ConsentChoice | null>('consent-choice', () => null)
  const bannerOpen = useState('consent-banner-open', () => false)
  const preferencesOpen = useState('consent-preferences-open', () => false)

  const hasFirstParty = config.firstPartyAnalytics === 'consent'
  const hasAnalytics = hasFirstParty || Boolean(config.ga4Id)
  const hasAds = Boolean(config.gadsId || config.metaPixelId)
  /** The banner is only needed when at least one consent-based tracker is configured. */
  const enabled = hasAnalytics || hasAds

  const adServiceNames = [config.gadsId && 'Google Ads', config.metaPixelId && 'Meta Pixel'].filter(Boolean) as string[]
  const analyticsServices = listServices([...(hasFirstParty ? ['our first-party counter'] : []), ...(config.ga4Id ? ['Google Analytics'] : [])])
  const services = listServices([...(analyticsServices ? [analyticsServices] : []), ...adServiceNames])
  const adServices = listServices(adServiceNames)

  /**
   * Called once on startup (client only): re-applies a stored choice. Returns whether the banner
   * must be shown; the caller opens it after hydration so server and client markup match.
   */
  function init(): boolean {
    const stored = readStored()
    if (stored) {
      choice.value = stored
      applyConsent(stored)
      return false
    }
    return enabled
  }

  function save(next: ConsentChoice): void {
    const previous = choice.value
    writeStored(next)
    choice.value = next
    bannerOpen.value = false
    preferencesOpen.value = false
    const withdrawn = previous && ((previous.analytics && !next.analytics) || (previous.ads && !next.ads))
    if (withdrawn) {
      clearTrackingCookies()
      window.location.reload()
      return
    }
    applyConsent(next)
    track('consent_choice', { analytics: next.analytics, ads: next.ads })
  }

  function openSettings(): void {
    bannerOpen.value = true
    preferencesOpen.value = true
  }

  return {
    choice,
    bannerOpen,
    preferencesOpen,
    enabled,
    hasAnalytics,
    hasAds,
    services,
    analyticsServices,
    adServices,
    init,
    save,
    openSettings,
    acceptAll: () => save({ analytics: hasAnalytics, ads: hasAds }),
    rejectAll: () => save({ analytics: false, ads: false }),
  }
}
