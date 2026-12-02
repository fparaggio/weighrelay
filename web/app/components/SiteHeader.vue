<script setup lang="ts">
const { experiment, t } = useExperiment()
const route = useRoute()
const onLanding = computed(() => route.meta.landing === true)
const link = (hash: string) => (onLanding.value ? hash : `/${hash}`)
</script>

<template>
  <header class="border-b border-slate-100 bg-white">
    <div class="container-page flex h-16 items-center justify-between gap-4">
      <NuxtLink to="/" class="flex items-center gap-2.5 rounded-lg" :aria-label="t(experiment.nav.ariaHome)">
        <BrandMark class="size-8" />
        <span class="text-lg font-semibold tracking-tight text-slate-900">{{ experiment.product.name }}</span>
      </NuxtLink>
      <nav aria-label="Main" class="flex items-center gap-1 sm:gap-2">
        <a
          :href="link('#how-it-works')"
          class="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline-block"
          >{{ experiment.nav.howItWorks }}</a
        >
        <a
          :href="link('#faq')"
          class="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline-block"
          >{{ experiment.nav.faq }}</a
        >
        <CtaLink
          target="#early-access"
          variant="plain"
          :params="{ location: 'header' }"
          class="ml-1 inline-flex min-h-10 items-center rounded-lg bg-accent-50 px-3.5 text-sm font-semibold text-accent-800 hover:bg-accent-100"
          >{{ experiment.nav.cta }}</CtaLink
        >
      </nav>
    </div>
  </header>
</template>
