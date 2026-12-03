<script setup lang="ts">
import { trackOncePerPage, track } from '~/utils/analytics'
import { buildCountryLists, type CountryOption } from '~/utils/countries'
import ChoiceGroup from './ChoiceGroup.vue'
import type { DeviceField } from '~/composables/useSurvey'

const emit = defineEmits<{ done: [] }>()
const { experiment, t } = useExperiment()
const c = experiment.compatibility
const { answers, save } = useSurvey()

const section = ref<HTMLElement | null>(null)
useSectionView(section, 'compatibility_section_view')

const errors = reactive<Record<DeviceField, string | null>>({ scale_brand: null, garmin_device: null, phone_os: null })
const groups = reactive<Partial<Record<DeviceField, InstanceType<typeof ChoiceGroup> | null>>>({})
const saved = ref(false)
const saving = ref(false)
const saveError = ref<string | null>(null)

const countries = ref<{ suggested: CountryOption[]; all: CountryOption[] } | null>(null)
onMounted(() => {
  countries.value = buildCountryLists(c.commonCountries)
})

const modelPlaceholder = computed(() =>
  answers.value.scale_brand === 'other' ? c.labels.scaleModelPlaceholderOther : c.labels.scaleModelPlaceholder,
)

function onStart() {
  saved.value = false
  trackOncePerPage('compatibility_form_start')
}

function clearError(field: DeviceField) {
  errors[field] = null
  onStart()
}

async function onSubmit() {
  if (saving.value) return
  saved.value = false
  saveError.value = null
  const missing = (['scale_brand', 'garmin_device', 'phone_os'] as const).filter((field) => !answers.value[field])
  for (const field of missing) errors[field] = experiment.signup.errors.requiredChoice
  if (missing.length) {
    groups[missing[0]!]?.focus()
    return
  }
  saving.value = true
  const result = await save('compatibility')
  saving.value = false
  if (!result.ok) {
    saveError.value = result.error === 'rate_limited' ? experiment.signup.errors.rateLimited : experiment.signup.errors.network
    return
  }
  saved.value = true
  track('compatibility_form_submit', {
    scale_brand: answers.value.scale_brand!,
    garmin_device: answers.value.garmin_device!,
    phone_os: answers.value.phone_os!,
  })
  emit('done')
}
</script>

<template>
  <section id="compatibility" ref="section" aria-labelledby="compatibility-title" class="survey-card">
    <p class="text-sm font-medium text-slate-500">{{ c.stepLabel }}</p>
    <h2 id="compatibility-title" class="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{{ t(c.title) }}</h2>
    <p class="mt-2 text-slate-600">{{ t(c.intro) }}</p>

    <form class="mt-8" novalidate @submit.prevent="onSubmit" @input="onStart">
      <fieldset :disabled="saving" class="grid min-w-0 gap-8">
      <ChoiceGroup
        :ref="(el) => (groups.scale_brand = el as InstanceType<typeof ChoiceGroup>)"
        v-model:value="answers.scale_brand"
        name="scale_brand"
        :legend="c.labels.scaleBrand"
        :options="c.options.scaleBrands"
        :error="errors.scale_brand"
        required
        @change="clearError('scale_brand')"
      />

      <div>
        <label for="scale-model" class="text-base font-semibold text-slate-900">
          {{ c.labels.scaleModel }} <span class="ml-1 text-sm font-normal text-slate-500">({{ c.labels.optional }})</span>
        </label>
        <input
          id="scale-model"
          v-model="answers.scale_model"
          type="text"
          name="scale_model"
          class="field-input mt-3 sm:max-w-md"
          :placeholder="modelPlaceholder"
          maxlength="80"
          autocomplete="off"
          enterkeyhint="next"
        />
      </div>

      <ChoiceGroup
        :ref="(el) => (groups.garmin_device = el as InstanceType<typeof ChoiceGroup>)"
        v-model:value="answers.garmin_device"
        name="garmin_device"
        :legend="c.labels.garminDevice"
        :options="c.options.garminDevices"
        :error="errors.garmin_device"
        required
        @change="clearError('garmin_device')"
      />

      <ChoiceGroup
        :ref="(el) => (groups.phone_os = el as InstanceType<typeof ChoiceGroup>)"
        v-model:value="answers.phone_os"
        name="phone_os"
        :legend="c.labels.phone"
        :options="c.options.phones"
        :error="errors.phone_os"
        required
        @change="clearError('phone_os')"
      />

      <div class="grid gap-8 border-t border-slate-100 pt-8">
        <ChoiceGroup
          v-model:value="answers.problem_signal"
          name="problem_signal"
          :legend="c.labels.problemSignal"
          :options="c.options.problemSignals"
          :optional-label="c.labels.optional"
          @change="onStart"
        />
        <div>
          <label for="country" class="text-base font-semibold text-slate-900">
            {{ c.labels.country }} <span class="ml-1 text-sm font-normal text-slate-500">({{ c.labels.optional }})</span>
          </label>
          <select id="country" v-model="answers.country" name="country" class="field-input mt-3 sm:max-w-md" autocomplete="country">
            <option :value="null">{{ c.labels.countryPlaceholder }}</option>
            <template v-if="countries">
              <optgroup :label="c.labels.countrySuggested">
                <option v-for="country in countries.suggested" :key="`s-${country.code}`" :value="country.code">{{ country.name }}</option>
              </optgroup>
              <optgroup :label="c.labels.countryAll">
                <option v-for="country in countries.all" :key="country.code" :value="country.code">{{ country.name }}</option>
              </optgroup>
            </template>
          </select>
        </div>

        <ChoiceGroup
          v-model:value="answers.workaround"
          name="workaround"
          :legend="c.labels.workaround"
          :options="c.options.workarounds"
          :optional-label="c.labels.optional"
          @change="onStart"
        />

        <ChoiceGroup
          v-model:values="answers.measurements"
          name="measurements"
          :legend="c.labels.measurements"
          :hint="c.labels.measurementsHint"
          :options="c.options.measurements"
          :optional-label="c.labels.optional"
          multiple
          @change="onStart"
        />
      </div>

      <div>
        <button type="submit" class="btn-primary w-full sm:w-auto">
          {{ saving ? experiment.earlyAccess.savingLabel : c.submitLabel }}
          <AppIcon name="arrow" class="size-5" />
        </button>
        <p class="mt-3 text-sm text-slate-600" role="status">
          <span v-if="saved" class="inline-flex items-start gap-2">
            <AppIcon name="check" class="mt-0.5 size-4 shrink-0 text-accent-700" />
            {{ t(c.savedMessage) }}
          </span>
        </p>
        <p v-if="saveError" role="alert" class="field-error">{{ saveError }}</p>
      </div>
      </fieldset>
    </form>
  </section>
</template>
