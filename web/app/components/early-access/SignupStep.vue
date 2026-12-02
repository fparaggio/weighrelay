<script setup lang="ts">
import { formatPrice, isValidEmail, suggestEmail } from '@weighrelay/shared'
import { track, trackOncePerPage } from '~/utils/analytics'
import ChoiceGroup from './ChoiceGroup.vue'
import { DEVICE_FIELDS, type DeviceField } from '~/composables/useSurvey'

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  reset: (id?: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
    onWeighRelayTurnstile?: () => void
  }
}

const { experiment, t } = useExperiment()
const s = experiment.signup
const c = experiment.compatibility
const config = useRuntimeConfig().public
const { answers, signedUp, devicesComplete, save } = useSurvey()

const email = ref('')
const comment = ref('')
const consent = ref(false)
const company = ref('')
const submitting = ref(false)
const formError = ref<string | null>(null)
const emailError = ref<string | null>(null)
const consentError = ref<string | null>(null)
const deviceErrors = reactive<Record<DeviceField, string | null>>({ scale_brand: null, garmin_device: null, phone_os: null })
const emailTouched = ref(false)
const inlineDevicesUsed = ref(false)
const confirmation = ref<HTMLElement | null>(null)
const emailInput = ref<HTMLInputElement | null>(null)

const showInlineDevices = computed(() => !devicesComplete.value || inlineDevicesUsed.value)
const suggestion = computed(() => (emailTouched.value ? suggestEmail(email.value) : null))

const labelOf = (list: { id: string; label: string }[], id: string | null) => list.find((o) => o.id === id)?.label ?? ''
const deviceSummary = computed(() => {
  const a = answers.value
  const scale = [labelOf(c.options.scaleBrands, a.scale_brand), a.scale_model?.trim()].filter(Boolean).join(' ')
  return [
    { label: c.labels.scaleBrand, value: scale },
    { label: c.labels.garminDevice, value: labelOf(c.options.garminDevices, a.garmin_device) },
    { label: c.labels.phone, value: labelOf(c.options.phones, a.phone_os) },
  ]
})
const priceSummary = computed(() => {
  const id = answers.value.price_choice
  const paid = experiment.pricing.paidOptions.find((o) => o.id === id)
  if (paid) return `${formatPrice(paid.amountCents, experiment.pricing.currency, experiment.pricing.locale)} ${paid.label}`
  return labelOf(experiment.pricing.otherOptions, id)
})

function onStart() {
  trackOncePerPage('email_form_start')
  loadTurnstile()
}

function onInlineDevice(field: DeviceField) {
  inlineDevicesUsed.value = true
  deviceErrors[field] = null
}

// --- Optional Cloudflare Turnstile (only when NUXT_PUBLIC_TURNSTILE_SITE_KEY is set) ---
const turnstileBox = ref<HTMLElement | null>(null)
const turnstileToken = ref<string | null>(null)
let turnstileRequested = false
let widgetId: string | undefined

function loadTurnstile() {
  if (!config.turnstileSiteKey || turnstileRequested || !turnstileBox.value) return
  turnstileRequested = true
  window.onWeighRelayTurnstile = () => {
    if (!window.turnstile || !turnstileBox.value) return
    widgetId = window.turnstile.render(turnstileBox.value, {
      sitekey: config.turnstileSiteKey,
      action: 'signup',
      appearance: 'interaction-only',
      callback: (token: string) => (turnstileToken.value = token),
      'expired-callback': () => (turnstileToken.value = null),
      'error-callback': () => (turnstileToken.value = null),
    })
  }
  const script = document.createElement('script')
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onWeighRelayTurnstile'
  script.async = true
  document.head.appendChild(script)
}

async function waitForTurnstile(): Promise<string | null> {
  if (!config.turnstileSiteKey) return null
  loadTurnstile()
  for (let i = 0; i < 40 && !turnstileToken.value; i++) await new Promise((r) => setTimeout(r, 250))
  return turnstileToken.value
}

const errorMessages: Record<string, string> = {
  rate_limited: s.errors.rateLimited,
  verification_failed: s.errors.verification,
  invalid_email: s.errors.emailInvalid,
}

async function onSubmit() {
  formError.value = null
  emailTouched.value = true
  const missing = DEVICE_FIELDS.filter((field) => !answers.value[field])
  for (const field of missing) deviceErrors[field] = s.errors.requiredChoice
  emailError.value = isValidEmail(email.value) ? null : s.errors.emailInvalid
  consentError.value = consent.value ? null : s.errors.consentRequired
  if (missing.length || emailError.value || consentError.value) {
    if (missing.length) inlineDevicesUsed.value = true
    await nextTick()
    const firstInvalid = document.querySelector<HTMLElement>('#join [aria-invalid="true"] input, #join input[aria-invalid="true"]')
    firstInvalid?.focus()
    return
  }

  submitting.value = true
  const token = await waitForTurnstile()
  const result = await save('signup', { email: email.value, comment: comment.value, hp: company.value, turnstileToken: token })
  submitting.value = false
  if (widgetId && window.turnstile) {
    window.turnstile.reset(widgetId)
    turnstileToken.value = null
  }
  if (!result.ok) {
    const message = errorMessages[result.error] ?? s.errors.network
    if (result.error === 'invalid_email') {
      emailError.value = message
      emailInput.value?.focus()
    } else {
      formError.value = message
    }
    return
  }
  track('email_signup', {
    scale_brand: answers.value.scale_brand ?? '',
    garmin_device: answers.value.garmin_device ?? '',
    phone_os: answers.value.phone_os ?? '',
    price_option: answers.value.price_choice ?? 'none',
  })
  signedUp.value = true
  await nextTick()
  confirmation.value?.focus()
}
</script>

<template>
  <section id="join" aria-labelledby="join-title" class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <p class="text-sm font-medium text-slate-500">{{ s.stepLabel }}</p>
    <h2 id="join-title" tabindex="-1" class="mt-1 text-2xl font-bold tracking-tight text-slate-950 focus:outline-none sm:text-3xl">
      {{ t(s.title) }}
    </h2>

    <div
      v-if="signedUp"
      ref="confirmation"
      tabindex="-1"
      role="status"
      class="mt-6 rounded-2xl border border-accent-200 bg-accent-50 p-5 focus:outline-none sm:p-6"
      data-testid="signup-confirmation"
    >
      <p class="flex items-center gap-2 text-lg font-semibold text-accent-900">
        <span class="grid size-7 place-items-center rounded-full bg-accent-700 text-white"><AppIcon name="check" class="size-4" /></span>
        {{ t(s.confirmationTitle) }}
      </p>
      <p class="mt-3 leading-7 text-slate-700">{{ t(s.confirmation) }}</p>
    </div>

    <template v-else>
      <p class="mt-2 text-slate-600">{{ t(s.text) }}</p>
      <form class="mt-8 grid gap-7" novalidate @submit.prevent="onSubmit" @input="onStart" @focusin.once="loadTurnstile">
        <div v-if="!showInlineDevices" class="rounded-2xl bg-slate-50 p-4 sm:p-5">
          <div class="flex items-center justify-between gap-4">
            <p class="text-sm font-semibold text-slate-900">{{ s.devicesLabel }}</p>
            <a href="#compatibility" class="inline-flex items-center gap-1 text-sm font-semibold text-accent-700 hover:text-accent-800">
              <AppIcon name="edit" class="size-4" />{{ s.editDevices }}
            </a>
          </div>
          <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            <div v-for="row in deviceSummary" :key="row.label">
              <dt class="text-slate-500">{{ row.label }}</dt>
              <dd class="font-medium text-slate-900">{{ row.value }}</dd>
            </div>
          </dl>
          <div v-if="priceSummary" class="mt-3 border-t border-slate-200 pt-3 text-sm">
            <span class="text-slate-500">{{ s.priceLabel }}:</span>
            <span class="ml-1 font-medium text-slate-900">{{ priceSummary }}</span>
            <a href="#pricing" class="ml-2 font-semibold text-accent-700 hover:text-accent-800">{{ s.editDevices }}</a>
          </div>
        </div>

        <div v-else class="grid gap-6 rounded-2xl bg-slate-50 p-4 sm:p-5">
          <p class="text-sm font-semibold text-slate-900">{{ s.devicesMissing }}</p>
          <ChoiceGroup
            v-model:value="answers.scale_brand"
            name="join_scale_brand"
            :legend="c.labels.scaleBrand"
            :options="c.options.scaleBrands"
            :error="deviceErrors.scale_brand"
            required
            @change="onInlineDevice('scale_brand')"
          />
          <ChoiceGroup
            v-model:value="answers.garmin_device"
            name="join_garmin_device"
            :legend="c.labels.garminDevice"
            :options="c.options.garminDevices"
            :error="deviceErrors.garmin_device"
            required
            @change="onInlineDevice('garmin_device')"
          />
          <ChoiceGroup
            v-model:value="answers.phone_os"
            name="join_phone_os"
            :legend="c.labels.phone"
            :options="c.options.phones"
            :error="deviceErrors.phone_os"
            required
            @change="onInlineDevice('phone_os')"
          />
        </div>

        <div>
          <label for="email" class="text-base font-semibold text-slate-900">{{ s.emailLabel }}</label>
          <input
            id="email"
            ref="emailInput"
            v-model="email"
            type="email"
            name="email"
            class="field-input mt-3 sm:max-w-md"
            :placeholder="s.emailPlaceholder"
            autocomplete="email"
            inputmode="email"
            autocapitalize="off"
            spellcheck="false"
            maxlength="254"
            required
            :aria-invalid="emailError ? 'true' : undefined"
            :aria-describedby="emailError ? 'email-error' : suggestion ? 'email-suggestion' : undefined"
            @blur="emailTouched = true"
            @input="emailError = null"
          />
          <p v-if="emailError" id="email-error" class="field-error">{{ emailError }}</p>
          <p v-else-if="suggestion" id="email-suggestion" class="mt-2 text-sm text-slate-600">
            <button type="button" class="font-medium text-accent-700 underline underline-offset-2" @click="email = suggestion">
              {{ t(s.emailSuggestion, { suggestion }) }}
            </button>
          </p>
        </div>

        <div>
          <label for="comment" class="text-base font-semibold text-slate-900">
            {{ s.commentLabel }} <span class="ml-1 text-sm font-normal text-slate-500">({{ c.labels.optional }})</span>
          </label>
          <textarea
            id="comment"
            v-model="comment"
            name="comment"
            rows="3"
            maxlength="1000"
            class="field-input mt-3 resize-y"
            :placeholder="s.commentPlaceholder"
          />
        </div>

        <!-- Honeypot: hidden from people and assistive technology; bots that fill it are discarded server-side. -->
        <div class="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
          <label for="company">Company</label>
          <input id="company" v-model="company" type="text" name="company" tabindex="-1" autocomplete="off" />
        </div>

        <div>
          <label class="flex cursor-pointer items-start gap-3">
            <input
              v-model="consent"
              type="checkbox"
              name="contact_consent"
              class="mt-0.5 size-5 shrink-0 cursor-pointer rounded border-slate-400 accent-accent-700"
              required
              :aria-invalid="consentError ? 'true' : undefined"
              :aria-describedby="consentError ? 'consent-error' : undefined"
              @change="consentError = null"
            />
            <span class="text-sm leading-6 text-slate-700">
              {{ t(s.consentLabel) }}
              <NuxtLink to="/privacy/" target="_blank" class="font-medium text-accent-700 underline underline-offset-2">{{ s.privacyLinkText }}</NuxtLink>
            </span>
          </label>
          <p v-if="consentError" id="consent-error" class="field-error">{{ consentError }}</p>
        </div>

        <div v-if="config.turnstileSiteKey" ref="turnstileBox" />

        <div>
          <button type="submit" class="btn-primary w-full sm:w-auto" :disabled="submitting" :aria-busy="submitting ? 'true' : undefined">
            {{ submitting ? s.submittingLabel : s.submitLabel }}
          </button>
          <p v-if="formError" class="field-error" role="alert">{{ formError }}</p>
        </div>
      </form>
    </template>
  </section>
</template>
