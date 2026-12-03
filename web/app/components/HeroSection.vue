<script setup lang="ts">
const props = defineProps<{ headline?: string; subtitle?: string }>()
const { experiment, t } = useExperiment()
const hero = experiment.hero
const headlineLines = computed(() => (props.headline ?? hero.headline).split(/(?<=\.)\s+/))
const checks = computed(() =>
  hero.supporting
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean),
)
</script>

<template>
  <section id="hero" aria-labelledby="hero-title" class="relative overflow-hidden">
    <div class="container-page grid items-center gap-6 pt-6 pb-12 sm:gap-10 sm:pt-10 sm:pb-16 lg:grid-cols-[1.05fr_1fr] lg:gap-2 lg:pt-10 lg:pb-20">
      <div>
        <p class="eyebrow flex items-center gap-2.5"><span class="size-2 shrink-0 rounded-full bg-accent-700" aria-hidden="true" />{{ t(hero.eyebrow) }}</p>
        <h1 id="hero-title" class="mt-6 text-[clamp(2.5rem,5vw,4.6rem)] leading-[1.04] font-semibold tracking-[-0.055em] text-slate-950">
          <span v-for="(line, index) in headlineLines" :key="index" class="block" :class="{ 'text-accent-700': index === headlineLines.length - 1 }">{{ t(line) }}{{ index < headlineLines.length - 1 ? ' ' : '' }}</span>
        </h1>
        <p class="mt-6 max-w-lg text-base leading-7 text-pretty text-slate-600 sm:text-lg sm:leading-8">{{ t(props.subtitle ?? hero.subtitle) }}</p>
        <ul class="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-700" role="list">
          <li v-for="item in checks" :key="item" class="flex items-start gap-2.5">
            <span class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent-100 text-accent-800">
              <AppIcon name="check" class="size-3.5" />
            </span>
            {{ item }}
          </li>
        </ul>
        <div class="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <CtaLink target="#early-access" event="hero_cta_click" :params="{ cta: 'primary' }" class="sm:px-6">
            {{ t(hero.primaryCta) }}
          </CtaLink>
          <CtaLink target="#compatibility" variant="secondary" event="hero_cta_click" :params="{ cta: 'secondary' }">
            {{ t(hero.secondaryCta) }}
          </CtaLink>
        </div>
        <p class="mt-5 flex max-w-lg items-start gap-2 text-xs leading-5 text-slate-600">
          <AppIcon name="info" class="mt-0.5 size-4 shrink-0" />
          <span>{{ t(hero.disclaimer) }}</span>
        </p>
      </div>
      <ConceptVisual />
    </div>
  </section>
</template>
