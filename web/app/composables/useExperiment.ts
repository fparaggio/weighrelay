import { experiment, fill, heroPrice } from '@weighrelay/shared'

const baseVars = {
  product: experiment.product.name,
  heroPrice: heroPrice(experiment.pricing),
}

/** Access to the experiment config plus `t()`, which fills {product}, {heroPrice} and any extra tokens. */
export function useExperiment() {
  const t = (template: string, vars: Record<string, string | undefined> = {}) => fill(template, { ...baseVars, ...vars })
  return { experiment, t }
}
