import { initAnalytics, startPageView, trackOncePerPage, trackPageView } from '~/utils/analytics'

export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig().public
  initAnalytics({
    apiBase: config.apiBase,
    ga4Id: config.ga4Id,
    gadsId: config.gadsId,
    gadsSignupLabel: config.gadsSignupLabel,
    gadsPriceLabel: config.gadsPriceLabel,
    metaPixelId: config.metaPixelId,
    firstPartyAnalytics: config.firstPartyAnalytics,
  })
  const consent = useConsent()
  const askForConsent = consent.init()

  nuxtApp.hook('app:mounted', () => {
    if (askForConsent) consent.bannerOpen.value = true
    document.documentElement.dataset.hydrated = 'true'
    trackPageView()
  })

  // Client-side navigation to another path starts a new page view (hash changes don't).
  let pendingPageView = false
  useRouter().afterEach((to, from) => {
    if (from.matched.length === 0 || to.path === from.path) return
    startPageView()
    pendingPageView = true
  })
  nuxtApp.hook('page:finish', () => {
    if (!pendingPageView) return
    pendingPageView = false
    // Give the head manager a tick to update document.title.
    setTimeout(trackPageView, 50)
  })

  let ticking = false
  const measureScroll = () => {
    ticking = false
    const doc = document.documentElement
    const scrollable = doc.scrollHeight - window.innerHeight
    if (scrollable <= 0) return
    const depth = (window.scrollY + window.innerHeight) / doc.scrollHeight
    if (depth >= 0.5) trackOncePerPage('scroll_50')
    if (depth >= 0.9) trackOncePerPage('scroll_90')
  }
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(measureScroll)
    },
    { passive: true },
  )
})
