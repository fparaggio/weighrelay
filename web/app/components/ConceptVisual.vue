<script setup lang="ts">
const { experiment, t } = useExperiment()

// Illustrative numbers only: a gently declining 30-day weight trend for the concept card.
const trend = [79.6, 79.4, 79.5, 79.2, 79.3, 79.0, 78.9, 79.1, 78.8, 78.7, 78.9, 78.6, 78.5, 78.6, 78.4]
const width = 400
const height = 64
const min = Math.min(...trend) - 0.2
const max = Math.max(...trend) + 0.2
const points = trend.map((v, i) => [(i / (trend.length - 1)) * width, height - ((v - min) / (max - min)) * height] as const)
const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
const area = `${line} L${width} ${height} L0 ${height} Z`
const last = points.at(-1)!
</script>

<template>
  <figure class="relative mx-auto w-full max-w-md lg:max-w-none">
    <div
      class="relative grid gap-3 rounded-[1.75rem] border border-slate-200 bg-slate-50/70 p-4 sm:p-6 lg:gap-4"
      aria-label="Concept: a smart scale measurement is relayed to Garmin Connect"
      role="img"
    >
      <!-- Scale measurement card -->
      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 text-sm font-medium text-slate-500">
            <AppIcon name="scale" class="size-5 text-slate-400" />
            Your smart scale
          </div>
          <span class="text-xs text-slate-500">07:12</span>
        </div>
        <div class="mt-3 flex items-baseline gap-1.5">
          <span class="text-4xl font-bold tracking-tight text-slate-950 tabular-nums">78.4</span>
          <span class="text-lg font-medium text-slate-500">kg</span>
        </div>
        <dl class="mt-4 grid grid-cols-3 gap-2 text-center">
          <div class="rounded-xl bg-slate-50 px-2 py-2">
            <dt class="text-[11px] font-medium text-slate-500">Body fat</dt>
            <dd class="text-sm font-semibold text-slate-900 tabular-nums">18.2%</dd>
          </div>
          <div class="rounded-xl bg-slate-50 px-2 py-2">
            <dt class="text-[11px] font-medium text-slate-500">Muscle</dt>
            <dd class="text-sm font-semibold text-slate-900 tabular-nums">61.0 kg</dd>
          </div>
          <div class="rounded-xl bg-slate-50 px-2 py-2">
            <dt class="text-[11px] font-medium text-slate-500">Water</dt>
            <dd class="text-sm font-semibold text-slate-900 tabular-nums">56.1%</dd>
          </div>
        </dl>
      </div>

      <!-- Relay connector -->
      <div class="flex items-center justify-center gap-3 py-0.5">
        <span class="h-px flex-1 bg-linear-to-r from-transparent to-accent-300" />
        <span class="inline-flex items-center gap-2 rounded-full border border-accent-200 bg-white px-3 py-1.5 text-xs font-semibold text-accent-800 shadow-sm">
          <AppIcon name="relay" class="size-4" />
          {{ experiment.product.name }}
        </span>
        <span class="h-px flex-1 bg-linear-to-l from-transparent to-accent-300" />
      </div>

      <!-- Destination card (generic, deliberately not imitating Garmin's interface) -->
      <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 text-sm font-medium text-slate-500">
            <AppIcon name="watch" class="size-5 text-slate-400" />
            Garmin Connect
          </div>
          <span class="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2 py-0.5 text-[11px] font-semibold text-accent-800">
            <AppIcon name="check" class="size-3" />
            Weight 78.4 kg
          </span>
        </div>
        <svg :viewBox="`-4 -6 ${width + 8} ${height + 12}`" class="mt-4 h-auto w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stop-color="#14b8a6" stop-opacity="0.18" />
              <stop offset="1" stop-color="#14b8a6" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path :d="area" fill="url(#trend-fill)" />
          <path :d="line" fill="none" stroke="#0f766e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          <circle :cx="last[0]" :cy="last[1]" r="4" fill="#fff" stroke="#0f766e" stroke-width="2.2" />
        </svg>
        <div class="mt-2 flex justify-between text-[11px] text-slate-500"><span>30 days</span><span>Today</span></div>
      </div>
    </div>
    <figcaption class="mt-3 text-center text-xs text-slate-500">{{ t(experiment.hero.visualCaption) }}</figcaption>
  </figure>
</template>
