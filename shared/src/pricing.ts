import type { ExperimentConfig, PriceOption } from './experiment.config'

type PricingConfig = ExperimentConfig['pricing']

export function formatPrice(amountCents: number, currency: string, locale: string): string {
  const amount = amountCents / 100
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount)
}

/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j] as T, out[i] as T]
  }
  return out
}

/** Paid options (shuffled when configured) first, then the non-paid options in their configured order. */
export function buildPriceOrder(pricing: PricingConfig, random: () => number = Math.random): string[] {
  const paid = pricing.paidOptions.map((o) => o.id)
  return [...(pricing.randomizePaidOrder ? shuffle(paid, random) : paid), ...pricing.otherOptions.map((o) => o.id)]
}

export function findPaidOption(pricing: PricingConfig, id: string | null | undefined): PriceOption | undefined {
  return pricing.paidOptions.find((o) => o.id === id)
}

export function heroPrice(pricing: PricingConfig): string {
  const anchor = findPaidOption(pricing, pricing.heroAnchorOptionId) ?? pricing.paidOptions[0]
  return anchor ? formatPrice(anchor.amountCents, pricing.currency, pricing.locale) : ''
}
