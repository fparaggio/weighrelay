<script setup lang="ts">
import CompatibilityStep from './CompatibilityStep.vue'
import PricingStep from './PricingStep.vue'
import SignupStep from './SignupStep.vue'

const { experiment, t } = useExperiment()

function goTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  el.querySelector<HTMLElement>('h2[tabindex="-1"]')?.focus({ preventScroll: true })
  history.replaceState(history.state, '', `#${id}`)
}
</script>

<template>
  <section id="early-access" aria-labelledby="early-access-title" class="border-t border-slate-200 bg-mist/70 py-16 sm:py-24">
    <div class="container-page max-w-3xl">
      <p id="early-access-title" class="eyebrow">{{ t(experiment.earlyAccess.title) }}</p>
      <p class="mt-2 text-lg text-slate-700">{{ t(experiment.earlyAccess.intro) }}</p>
      <p class="mt-3 max-w-xl text-sm leading-6 text-slate-600">{{ t(experiment.earlyAccess.partialNotice) }}</p>
      <div class="mt-8 grid gap-6">
        <CompatibilityStep @done="goTo('pricing')" />
        <PricingStep @done="goTo('join')" />
        <SignupStep />
      </div>
      <!-- v-text: browsers with JS parse noscript children as raw text, which an element child can't hydrate against. -->
      <noscript class="mt-6 block rounded-xl bg-amber-50 p-4 text-amber-900" v-text="experiment.noscript" />
    </div>
  </section>
</template>
