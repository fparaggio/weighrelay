export interface PageSeo {
  title: string
  description: string
  /** Path with trailing slash, e.g. "/" or "/sync/xiaomi/". */
  path: string
  noindex?: boolean
}

/** Title, description, canonical URL and social cards for a page. */
export function usePageSeo(seo: PageSeo) {
  const { experiment, t } = useExperiment()
  const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/+$/, '')
  const url = `${siteUrl}${seo.path}`
  const title = t(seo.title)
  const description = t(seo.description)

  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogType: 'website',
    ogUrl: url,
    ogSiteName: experiment.product.name,
    ogLocale: 'en_US',
    ogImage: `${siteUrl}/og.png`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: t(experiment.seo.ogImageAlt),
    twitterCard: 'summary_large_image',
    robots: seo.noindex ? 'noindex, follow' : 'index, follow',
  })
  useHead({ link: [{ rel: 'canonical', href: url }] })
}
