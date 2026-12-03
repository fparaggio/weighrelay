<script setup lang="ts">
const { experiment } = useExperiment()
const consent = useConsent()
const legal = experiment.legal
const product = experiment.product.name
const ga4Id = useRuntimeConfig().public.ga4Id
const gaStreamCookie = ga4Id ? `_ga_${ga4Id.replace(/^G-/, '')}` : '_ga_<container-id>'

usePageSeo({
  title: `Cookie Policy | ${product}`,
  description: `Which cookies and similar technologies ${product} uses, and how to change your choice.`,
  path: '/cookies/',
})
</script>

<template>
  <article class="container-page max-w-3xl py-12 sm:py-16">
    <h1 class="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Cookie Policy</h1>
    <p class="mt-2 text-sm text-slate-500">Last updated: {{ legal.lastUpdated }}</p>

    <div class="prose-legal mt-8">
      <p>
        This site works without cookies. Analytics and advertising tools that set cookies are only loaded after you allow them, and you
        can change your choice at any time.
      </p>
      <p v-if="consent.enabled">
        <button type="button" class="btn-secondary" @click="consent.openSettings()">{{ experiment.footer.cookieSettings }}</button>
      </p>

      <h2>Strictly necessary</h2>
      <table>
        <thead>
          <tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Purpose</th><th scope="col">Duration</th></tr>
        </thead>
        <tbody>
          <tr><td>wr_consent</td><td>Local storage</td><td>Remembers your privacy choice.</td><td>Until you change it or clear your browser data</td></tr>
        </tbody>
      </table>
      <p>
        If bot protection (Cloudflare Turnstile) is enabled, it runs when you start filling in the email form and may store technical
        data needed to tell people and bots apart.
      </p>

      <h2>First-party counting (only with consent)</h2>
      <p>
        If enabled, and only after you allow analytics, we count page views, section views, scroll depth and form steps without cookies. Each
        page view gets a random ID that exists only in memory. These counts are not linked to your email address.
        Rejecting analytics does not stop you from submitting survey answers or joining the list.
      </p>

      <h2>Analytics (only with consent)</h2>
      <table>
        <thead>
          <tr><th scope="col">Name</th><th scope="col">Provider</th><th scope="col">Purpose</th><th scope="col">Duration</th></tr>
        </thead>
        <tbody>
          <tr><td>_ga</td><td>Google Analytics</td><td>Distinguishes visitors.</td><td>2 years</td></tr>
          <tr><td>{{ gaStreamCookie }}</td><td>Google Analytics</td><td>Keeps session state.</td><td>2 years</td></tr>
        </tbody>
      </table>

      <h2>Advertising (only with consent)</h2>
      <table>
        <thead>
          <tr><th scope="col">Name</th><th scope="col">Provider</th><th scope="col">Purpose</th><th scope="col">Duration</th></tr>
        </thead>
        <tbody>
          <tr><td>_gcl_au</td><td>Google Ads</td><td>Measures whether an ad click led to a sign-up.</td><td>90 days</td></tr>
          <tr><td>_fbp</td><td>Meta Pixel</td><td>Measures whether an ad led to a sign-up.</td><td>90 days</td></tr>
        </tbody>
      </table>
      <p>
        We use Google Consent Mode: until you consent, Google tags are not loaded at all. When you withdraw consent we delete these
        cookies and reload the page.
      </p>

      <h2>Questions</h2>
      <p>
        See the <NuxtLink to="/privacy/">Privacy Policy</NuxtLink> or email
        <a :href="`mailto:${legal.contactEmail}`">{{ legal.contactEmail }}</a>.
      </p>
    </div>
  </article>
</template>
