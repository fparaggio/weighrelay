<script setup lang="ts">
import { formatPrice, type Option, type PriceOption } from '@weighrelay/shared'
import { track } from '~/utils/analytics'

const emit = defineEmits<{ done: [] }>()
const { experiment, t } = useExperiment()
const p = experiment.pricing
const { answers, priceOrder, shufflePrices, save } = useSurvey()

const section = ref<HTMLElement | null>(null)
useSectionView(section, 'pricing_section_view')
onMounted(shufflePrices)

type Item = { kind: 'paid'; option: PriceOption; price: string } | { kind: 'other'; option: Option }
const items = computed(() =>
  priceOrder.value
    .map((id): Item | null => {
      const paid = p.paidOptions.find((o) => o.id === id)
      if (paid) return { kind: 'paid', option: paid, price: formatPrice(paid.amountCents, p.currency, p.locale) }
      const other = p.otherOptions.find((o) => o.id === id)
      return other ? { kind: 'other', option: other } : null
    })
    .filter((item): item is Item => item !== null),
)
const paidItems = computed(() => items.value.filter((i) => i.kind === 'paid'))
const otherItems = computed(() => items.value.filter((i) => i.kind === 'other'))

const status = ref<'idle' | 'saved'>('idle')
let timer: ReturnType<typeof setTimeout> | undefined

function select(id: string) {
  answers.value.price_choice = id
  status.value = 'idle'
  const paid = p.paidOptions.find((o) => o.id === id)
  track('price_option_selected', {
    price_option: id,
    price_position: priceOrder.value.indexOf(id) + 1,
    price_amount: paid ? paid.amountCents / 100 : 0,
    currency: p.currency,
  })
  clearTimeout(timer)
  timer = setTimeout(async () => {
    const result = await save('pricing')
    if (result.ok) status.value = 'saved'
  }, 800)
}
onBeforeUnmount(() => clearTimeout(timer))

const optionClass =
  'relative flex cursor-pointer rounded-2xl border border-slate-300 bg-white transition-colors hover:border-slate-400 has-[:checked]:border-accent-700 has-[:checked]:bg-accent-50 has-[:checked]:ring-1 has-[:checked]:ring-accent-700 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-700'
</script>

<template>
  <section id="pricing" ref="section" aria-labelledby="pricing-title" class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <p class="text-sm font-medium text-slate-500">{{ p.stepLabel }}</p>
    <h2 id="pricing-title" tabindex="-1" class="mt-1 text-2xl font-bold tracking-tight text-slate-950 focus:outline-none sm:text-3xl">
      {{ t(p.title) }}
    </h2>
    <p class="mt-2 text-slate-600">{{ t(p.intro) }}</p>

    <fieldset class="mt-8">
      <legend class="text-base font-semibold text-slate-900">{{ t(p.question) }}</legend>
      <div class="mt-3 grid gap-3 sm:grid-cols-3">
        <label v-for="item in paidItems" :key="item.option.id" :class="optionClass" class="items-baseline gap-3 py-4 pr-12 pl-5 sm:flex-col sm:items-start sm:gap-1 sm:py-5">
          <input
            class="peer sr-only"
            type="radio"
            name="price_choice"
            :value="item.option.id"
            :checked="answers.price_choice === item.option.id"
            @change="select(item.option.id)"
          />
          <span class="text-2xl font-bold tracking-tight text-slate-950 tabular-nums">{{ item.kind === 'paid' ? item.price : '' }}</span>
          <span class="text-sm text-slate-600">{{ item.option.label }}</span>
          <AppIcon name="check" class="absolute top-1/2 right-4 hidden size-5 -translate-y-1/2 text-accent-700 peer-checked:block sm:top-4 sm:translate-y-0" />
        </label>
      </div>
      <div class="my-4 flex items-center gap-3 text-xs font-medium tracking-wide text-slate-500 uppercase" aria-hidden="true">
        <span class="h-px flex-1 bg-slate-200" />or<span class="h-px flex-1 bg-slate-200" />
      </div>
      <div class="grid gap-3 sm:grid-cols-2">
        <label v-for="item in otherItems" :key="item.option.id" :class="optionClass" class="items-center gap-3 px-5 py-3.5">
          <input
            class="peer sr-only"
            type="radio"
            name="price_choice"
            :value="item.option.id"
            :checked="answers.price_choice === item.option.id"
            @change="select(item.option.id)"
          />
          <span class="text-[0.95rem] font-medium text-slate-800">{{ item.option.label }}</span>
          <AppIcon name="check" class="ml-auto hidden size-5 shrink-0 text-accent-700 peer-checked:block" />
        </label>
      </div>
    </fieldset>

    <p class="mt-5 flex items-start gap-2 text-sm text-slate-500">
      <AppIcon name="info" class="mt-0.5 size-4 shrink-0" />
      <span>{{ t(p.note) }}</span>
    </p>

    <div class="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
      <button type="button" class="btn-secondary w-full sm:w-auto" @click="emit('done')">
        {{ p.continueLabel }}
        <AppIcon name="arrow" class="size-5" />
      </button>
      <p class="text-sm text-slate-600" role="status">
        <span v-if="status === 'saved'" class="inline-flex items-center gap-2">
          <AppIcon name="check" class="size-4 text-accent-700" />{{ t(p.savedMessage) }}
        </span>
      </p>
    </div>
  </section>
</template>
