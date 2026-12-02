<script setup lang="ts">
const props = defineProps<{ headline?: string; subtitle?: string }>()
const { experiment, t } = useExperiment()
const hero = experiment.hero
const checks = computed(() =>
  hero.supporting
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean),
)
</script>

<template>
  <section id="hero" aria-labelledby="hero-title" class="relative overflow-hidden">
    <div class="container-page grid items-center gap-10 pt-10 pb-14 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-20 lg:pb-24">
      <div>
        <p class="eyebrow">{{ t(hero.eyebrow) }}</p>
        <h1 id="hero-title" class="mt-3 text-4xl leading-[1.08] font-bold tracking-tight text-balance text-slate-950 sm:text-5xl lg:text-[3.5rem]">
          {{ t(props.headline ?? hero.headline) }}
        </h1>
        <p class="mt-5 max-w-xl text-lg leading-8 text-pretty text-slate-600">{{ t(props.subtitle ?? hero.subtitle) }}</p>
        <ul class="mt-6 grid gap-2.5 text-base text-slate-800" role="list">
          <li v-for="item in checks" :key="item" class="flex items-start gap-2.5">
            <span class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent-100 text-accent-800">
              <AppIcon name="check" class="size-3.5" />
            </span>
            {{ item }}
          </li>
        </ul>
        <div class="mt-8 flex flex-col gap-3 sm:flex-row">
          <CtaLink target="#early-access" event="hero_cta_click" :params="{ cta: 'primary' }" class="sm:px-6">
            {{ t(hero.primaryCta) }}
          </CtaLink>
          <CtaLink target="#compatibility" variant="secondary" event="hero_cta_click" :params="{ cta: 'secondary' }">
            {{ t(hero.secondaryCta) }}
          </CtaLink>
        </div>
        <p class="mt-5 flex max-w-xl items-start gap-2 text-sm leading-6 text-slate-500">
          <AppIcon name="info" class="mt-0.5 size-4 shrink-0" />
          <span>{{ t(hero.disclaimer) }}</span>
        </p>
      </div>
      <ConceptVisual />
    </div>
  </section>
</template>
