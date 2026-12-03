import {
  buildPriceOrder,
  experiment,
  findPaidOption,
  fill,
  heroPrice,
  type ResponsePayload,
  type Stage,
  type SurveyAnswers,
} from '@weighrelay/shared'
import { postResponse, type ApiResult } from '~/utils/api'
import { getAttribution, getLandingPath, getResponseId } from '~/utils/analytics'

export type DeviceField = 'scale_brand' | 'garmin_device' | 'phone_os'
export const DEVICE_FIELDS: DeviceField[] = ['scale_brand', 'garmin_device', 'phone_os']

export interface SignupFields {
  email: string
  comment: string
  hp: string
  turnstileToken: string | null
}

// Saves run only in the browser. Serialize snapshots so an older request cannot finish last.
let pendingSave: Promise<ApiResult> = Promise.resolve({ ok: true })

function emptyAnswers(): SurveyAnswers {
  return {
    problem_signal: null,
    scale_brand: null,
    scale_model: null,
    garmin_device: null,
    phone_os: null,
    country: null,
    workaround: null,
    measurements: [],
    price_choice: null,
    price_amount_cents: null,
    price_currency: null,
    price_position: null,
    price_order: [],
  }
}

/** Survey answers shared by the three steps. State lives in memory for the current page load only. */
export function useSurvey() {
  const answers = useState<SurveyAnswers>('survey-answers', emptyAnswers)
  /** Display order of the price options; paid options are shuffled on the client (see shufflePrices). */
  const priceOrder = useState<string[]>('survey-price-order', () => buildPriceOrder({ ...experiment.pricing, randomizePaidOrder: false }))
  const priceShuffled = useState('survey-price-shuffled', () => false)
  const prefillBrand = useState<string | null>('survey-prefill-brand', () => null)
  const signedUp = useState('survey-signed-up', () => false)
  const config = useRuntimeConfig().public

  const devicesComplete = computed(() => DEVICE_FIELDS.every((field) => Boolean(answers.value[field])))

  function shufflePrices(): void {
    if (priceShuffled.value || !experiment.pricing.randomizePaidOrder) return
    priceOrder.value = buildPriceOrder(experiment.pricing)
    priceShuffled.value = true
  }

  function setPrefillBrand(brand: string): void {
    prefillBrand.value = brand
    if (!answers.value.scale_brand) answers.value.scale_brand = brand
  }

  function snapshot(): SurveyAnswers {
    const a = answers.value
    const paid = findPaidOption(experiment.pricing, a.price_choice)
    const position = a.price_choice ? priceOrder.value.indexOf(a.price_choice) + 1 : 0
    return {
      ...a,
      scale_model: a.scale_model?.trim() || null,
      measurements: [...a.measurements],
      price_amount_cents: paid ? paid.amountCents : null,
      price_currency: paid ? experiment.pricing.currency : null,
      price_position: position > 0 ? position : null,
      price_order: a.price_choice ? [...priceOrder.value] : [],
    }
  }

  function payload(stage: Stage, signup?: SignupFields): ResponsePayload {
    return {
      response_id: getResponseId(),
      stage,
      experiment_id: experiment.experimentId,
      variant: experiment.variant,
      cta_text: fill(experiment.hero.primaryCta, { heroPrice: heroPrice(experiment.pricing) }),
      landing_path: getLandingPath(),
      prefill_brand: prefillBrand.value,
      answers: snapshot(),
      attribution: getAttribution(),
      email: signup ? signup.email.trim() : null,
      comment: signup ? signup.comment.trim() || null : null,
      contact_consent: Boolean(signup),
      consent_text_version: signup ? experiment.signup.consentTextVersion : null,
      hp: signup ? signup.hp || null : null,
      elapsed_ms: signup ? Math.round(performance.now()) : null,
      turnstile_token: signup?.turnstileToken ?? null,
    }
  }

  function save(stage: Stage, signup?: SignupFields): Promise<ApiResult> {
    const body = payload(stage, signup)
    pendingSave = pendingSave.then(() => postResponse(config.apiBase, body))
    return pendingSave
  }

  return { answers, priceOrder, prefillBrand, signedUp, devicesComplete, shufflePrices, setPrefillBrand, snapshot, save }
}
