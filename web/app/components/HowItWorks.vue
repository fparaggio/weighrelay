<script setup lang="ts">
const { experiment, t } = useExperiment()
</script>

<template>
  <section id="how-it-works" aria-labelledby="how-title" class="py-16 sm:py-24">
    <div class="container-page">
      <h2 id="how-title" class="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{{ t(experiment.howItWorks.title) }}</h2>
      <ol class="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-6" role="list">
        <li v-for="(step, index) in experiment.howItWorks.steps" :key="step.title" class="relative rounded-3xl bg-mist/60 p-6 sm:p-7">
          <div class="flex items-center gap-3">
            <span class="text-4xl font-light tracking-tight text-accent-800">0{{ index + 1 }}</span>
            <AppIcon :name="step.icon" class="ml-auto size-7 text-accent-700" />
          </div>
          <h3 class="mt-5 text-lg font-semibold text-slate-900">{{ t(step.title) }}</h3>
          <p class="mt-2 leading-7 text-slate-600">{{ t(step.body) }}</p>
        </li>
      </ol>
      <p class="mt-6 flex max-w-3xl items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
        <AppIcon name="info" class="mt-0.5 size-4 shrink-0 text-slate-500" />
        <span>{{ t(experiment.howItWorks.note) }}</span>
      </p>
      <div class="mt-8">
        <CtaLink target="#early-access" :params="{ location: 'how_it_works' }">{{ t(experiment.hero.primaryCta) }}</CtaLink>
      </div>
    </div>
  </section>
</template>
