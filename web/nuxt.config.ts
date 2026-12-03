import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { experiment } from '../shared/src/experiment.config'

const sharedEntry = fileURLToPath(new URL('../shared/src/index.ts', import.meta.url))
const firstPartyAnalytics = process.env.NUXT_PUBLIC_FIRST_PARTY_ANALYTICS ?? 'consent'
if (!['consent', 'off'].includes(firstPartyAnalytics)) {
  throw new Error('NUXT_PUBLIC_FIRST_PARTY_ANALYTICS must be "consent" or "off". The unconditional "always" mode is no longer supported.')
}

const brandRoutes = experiment.compatibility.options.scaleBrands
  .filter((brand) => brand.landingPage)
  .map((brand) => `/sync/${brand.id}/`)

if (process.argv.includes('generate') && !process.env.NUXT_PUBLIC_API_BASE) {
  throw new Error('Set NUXT_PUBLIC_API_BASE (the URL of the deployed API Worker) before running `nuxt generate`.')
}

export default defineNuxtConfig({
  compatibilityDate: '2026-11-25',
  devtools: { enabled: false },
  telemetry: false,
  css: ['~/assets/css/main.css'],
  alias: { '@weighrelay/shared': sharedEntry },
  vite: {
    plugins: [tailwindcss()],
  },
  // Every value can be overridden at build time with NUXT_PUBLIC_<NAME> (e.g. NUXT_PUBLIC_GA4_ID).
  // Trackers stay completely off while their ID is empty.
  runtimeConfig: {
    public: {
      siteUrl: experiment.site.defaultUrl,
      apiBase: 'http://localhost:8787',
      ga4Id: '',
      gadsId: '',
      gadsSignupLabel: '',
      gadsPriceLabel: '',
      metaPixelId: '',
      turnstileSiteKey: '',
      /** First-party funnel events require analytics consent, or can be switched off. */
      firstPartyAnalytics,
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: experiment.site.themeColor },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/inter-latin-wght-normal.woff2', crossorigin: '' },
      ],
    },
  },
  router: {
    options: { strict: false },
  },
  nitro: {
    prerender: {
      routes: ['/', '/privacy/', '/cookies/', ...brandRoutes, '/sitemap.xml', '/robots.txt'],
      crawlLinks: false,
      failOnError: true,
    },
  },
  typescript: {
    tsConfig: { compilerOptions: { noUncheckedIndexedAccess: true } },
  },
})
