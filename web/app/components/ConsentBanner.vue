<script setup lang="ts">
const { experiment, t } = useExperiment()
const consent = useConsent()
const cfg = experiment.consent

const analytics = ref(false)
const ads = ref(false)
watch(
  () => consent.preferencesOpen.value,
  (open) => {
    if (!open) return
    analytics.value = consent.choice.value?.analytics ?? false
    ads.value = consent.choice.value?.ads ?? false
  },
  { immediate: true },
)

function close() {
  // Closing without a choice is only possible when one has been made before (settings reopened).
  if (consent.choice.value) {
    consent.bannerOpen.value = false
    consent.preferencesOpen.value = false
  }
}
</script>

<template>
  <div
    v-if="consent.bannerOpen.value"
    role="dialog"
    aria-modal="false"
    aria-labelledby="consent-title"
    class="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-5"
    @keydown.esc="close"
  >
    <div class="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:p-6">
      <h2 id="consent-title" class="text-base font-semibold text-slate-900">{{ cfg.title }}</h2>
      <p class="mt-2 text-sm leading-6 text-slate-600">
        {{ t(cfg.body, { services: consent.services }) }}
        <NuxtLink to="/cookies/" class="font-medium text-accent-700 underline underline-offset-2">{{ experiment.footer.cookies }}</NuxtLink>
      </p>

      <div v-if="consent.preferencesOpen.value" class="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-sm">
        <label class="flex items-start gap-3 text-slate-500">
          <input type="checkbox" checked disabled class="mt-0.5 size-4.5 shrink-0 accent-accent-700" />
          <span><span class="font-semibold text-slate-700">{{ cfg.necessaryLabel }}</span> — {{ cfg.necessaryDescription }}</span>
        </label>
        <label v-if="consent.hasAnalytics" class="flex cursor-pointer items-start gap-3">
          <input v-model="analytics" type="checkbox" name="consent_analytics" class="mt-0.5 size-4.5 shrink-0 cursor-pointer accent-accent-700" />
          <span><span class="font-semibold text-slate-900">{{ cfg.analyticsLabel }}</span> — {{ t(cfg.analyticsDescription, { services: consent.analyticsServices }) }}</span>
        </label>
        <label v-if="consent.hasAds" class="flex cursor-pointer items-start gap-3">
          <input v-model="ads" type="checkbox" name="consent_ads" class="mt-0.5 size-4.5 shrink-0 cursor-pointer accent-accent-700" />
          <span><span class="font-semibold text-slate-900">{{ cfg.adsLabel }}</span> — {{ t(cfg.adsDescription, { adServices: consent.adServices }) }}</span>
        </label>
      </div>

      <div class="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:flex sm:justify-end">
        <button
          v-if="!consent.preferencesOpen.value"
          type="button"
          class="btn-secondary order-last col-span-2 min-h-11 py-2 text-sm sm:order-none"
          @click="consent.preferencesOpen.value = true"
        >
          {{ cfg.preferences }}
        </button>
        <button v-else type="button" class="btn-secondary order-last col-span-2 min-h-11 py-2 text-sm sm:order-none" @click="consent.save({ analytics, ads })">
          {{ cfg.save }}
        </button>
        <button type="button" class="btn-secondary min-h-11 px-3 py-2 text-sm sm:px-5" @click="consent.rejectAll()">{{ cfg.rejectAll }}</button>
        <button type="button" class="btn-secondary min-h-11 px-3 py-2 text-sm sm:px-5" @click="consent.acceptAll()">{{ cfg.acceptAll }}</button>
      </div>
    </div>
  </div>
</template>
