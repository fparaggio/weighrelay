<script setup lang="ts">
const { experiment, t } = useExperiment()
</script>

<template>
  <section aria-labelledby="problem-title" class="border-t border-slate-100 bg-slate-50 py-16 sm:py-20">
    <div class="container-page">
      <h2 id="problem-title" class="max-w-2xl text-3xl font-bold tracking-tight text-balance text-slate-950 sm:text-4xl">
        {{ t(experiment.problem.title) }}
      </h2>
      <ul class="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-6" role="list">
        <li v-for="item in experiment.problem.items" :key="item.title" class="rounded-2xl border border-slate-200 bg-white p-6">
          <span class="grid size-11 place-items-center rounded-xl bg-accent-50 text-accent-700">
            <AppIcon :name="item.icon" class="size-6" />
          </span>
          <h3 class="mt-4 text-lg font-semibold text-slate-900">{{ t(item.title) }}</h3>
          <p class="mt-2 leading-7 text-slate-600">{{ t(item.body) }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>
