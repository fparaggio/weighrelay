<script setup lang="ts">
import EarlyAccess from './early-access/EarlyAccess.vue'

defineProps<{ headline?: string; subtitle?: string }>()
const { experiment, t } = useExperiment()
</script>

<template>
  <div>
    <HeroSection :headline="headline" :subtitle="subtitle" />
    <ProblemSection />
    <HowItWorks />
    <EarlyAccess />
    <FaqSection />
    <section aria-label="Early access" class="pb-20">
      <div class="container-page max-w-3xl">
        <div class="flex flex-col items-start gap-5 rounded-3xl bg-slate-950 p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <p class="text-xl font-semibold text-balance">{{ t(experiment.signup.title) }}</p>
          <CtaLink target="#early-access" :params="{ location: 'closing' }" class="shrink-0 bg-white! text-slate-950! hover:bg-accent-50!">
            {{ t(experiment.signup.submitLabel) }}
          </CtaLink>
        </div>
      </div>
    </section>
    <StickyCta />
  </div>
</template>
