<script setup lang="ts">
const { experiment, t } = useExperiment()
const legal = experiment.legal
const product = experiment.product.name

usePageSeo({
  title: `Privacy Policy | ${product}`,
  description: `How ${product} handles survey answers, email addresses and analytics during the validation phase.`,
  path: '/privacy/',
})
</script>

<template>
  <article class="container-page max-w-3xl py-12 sm:py-16">
    <h1 class="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Privacy Policy</h1>
    <p class="mt-2 text-sm text-slate-500">Last updated: {{ legal.lastUpdated }}</p>

    <div class="prose-legal mt-8">
      <p>
        {{ product }} is a product concept that has not launched. This website exists to measure interest and to learn which devices
        people use before deciding whether to build it. This policy explains what data we collect while doing that.
      </p>

      <h2>Who is responsible</h2>
      <p>
        {{ legal.operatorName }}, {{ legal.operatorAddress }}. Contact:
        <a :href="`mailto:${legal.contactEmail}`">{{ legal.contactEmail }}</a>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Survey answers</strong>: your scale brand and model, Garmin device, smartphone type, country, current workaround,
          whether you experience the sync problem, the measurements you care about, your price answer and any comment. Answers are saved when you press “Save and continue” or
          pick a price, even if you don’t leave an email address. They are stored under a random ID that is created for each page load.
        </li>
        <li>
          <strong>Email address</strong> and a record of your consent (the version of the consent text and the time), if you join the
          early access list.
        </li>
        <li>
          <strong>Visit context</strong> stored with your answers: the page you landed on, campaign parameters in the link you followed
          (utm_source, utm_medium, utm_campaign, utm_term, utm_content), the domain of the referring website, whether you came from an ad
          click (only the type of ad click identifier, never the identifier itself), your approximate country derived from your IP address,
          whether you used a phone, tablet or computer, and your browser language.
        </li>
        <li>
          <strong>Interaction counts, only with analytics consent</strong>: which sections were viewed and which buttons were used, tied to a random ID that
          is new for every page view and is not linked to your email address or survey answers.
        </li>
        <li>
          <strong>Security data</strong>: to stop abuse we keep a short-lived, salted one-way hash derived from your IP address and the date.
          We don’t store your IP address itself. These hashes are deleted after about a day.
        </li>
      </ul>

      <h2>Why we use it and on what legal basis</h2>
      <ul>
        <li>Evaluating demand, compatibility and pricing from survey answers and visit context: our legitimate interest in deciding whether to build the product (Art. 6(1)(f) GDPR).</li>
        <li>Emailing you about early access and whether your setup can be supported: your consent (Art. 6(1)(a) GDPR), which you can withdraw at any time.</li>
        <li>Preventing spam and abuse: our legitimate interest in keeping the survey reliable (Art. 6(1)(f) GDPR).</li>
        <li>First-party analytics and optional analytics/advertising tools (Google Analytics, Google Ads, Meta Pixel): only with your consent (Art. 6(1)(a) GDPR). See the <NuxtLink to="/cookies/">Cookie Policy</NuxtLink>.</li>
      </ul>
      <p>We don’t sell your data, we don’t use it for automated decisions about you, and we won’t add you to unrelated mailing lists.</p>

      <h2>Who processes it for us</h2>
      <ul>
        <li><strong>Cloudflare</strong>: runs the form API and database, and may provide bot protection (Turnstile).</li>
        <li><strong>GitHub</strong>: hosts this website and may log technical request data such as IP addresses.</li>
        <li><strong>Google</strong> (Analytics, Ads) and <strong>Meta</strong> (Pixel): only if enabled and only after you consent.</li>
      </ul>
      <p>
        Some of these providers process data outside the EU/EEA, in particular in the United States. Transfers rely on the EU–US Data
        Privacy Framework or the European Commission’s Standard Contractual Clauses.
      </p>

      <h2>How long we keep it</h2>
      <p>{{ legal.retention }}</p>

      <h2>Your rights</h2>
      <p>
        You can ask for access to, correction or deletion of your data, ask us to restrict or stop processing it, ask for a copy in a
        portable format, and withdraw consent at any time. Email <a :href="`mailto:${legal.contactEmail}`">{{ legal.contactEmail }}</a> from
        the address you signed up with. You also have the right to complain to a data protection supervisory authority.
      </p>

      <h2>Changes</h2>
      <p>If we change how we handle data, we’ll update this page and the date above.</p>
      <p class="text-sm text-slate-500">{{ t(experiment.footer.nonAffiliation) }}</p>
    </div>
  </article>
</template>
