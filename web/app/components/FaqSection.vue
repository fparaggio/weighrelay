<script setup lang="ts">
const { experiment, t } = useExperiment()
</script>

<template>
  <section id="faq" aria-labelledby="faq-title" class="border-t border-slate-100 py-16 sm:py-20">
    <div class="container-page max-w-3xl">
      <h2 id="faq-title" class="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{{ t(experiment.faq.title) }}</h2>
      <div class="mt-8 divide-y divide-slate-200 border-y border-slate-200">
        <details v-for="item in experiment.faq.items" :key="item.question" class="group">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-base font-semibold text-slate-900">
            {{ t(item.question) }}
            <span class="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition-transform group-open:rotate-45" aria-hidden="true">
              <svg viewBox="0 0 16 16" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 3v10M3 8h10" /></svg>
            </span>
          </summary>
          <p class="pb-5 leading-7 text-slate-600">{{ t(item.answer) }}</p>
        </details>
      </div>
    </div>
  </section>
</template>
