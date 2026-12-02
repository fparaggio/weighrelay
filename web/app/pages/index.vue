<script setup lang="ts">
const { experiment } = useExperiment()
const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/+$/, '')

definePageMeta({ landing: true })
usePageSeo({ ...experiment.seo.home, path: '/' })

useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: `${siteUrl}/`, name: experiment.product.name, inLanguage: 'en' },
          {
            '@type': 'Organization',
            '@id': `${siteUrl}/#organization`,
            name: experiment.product.name,
            url: `${siteUrl}/`,
            logo: `${siteUrl}/apple-touch-icon.png`,
            email: experiment.legal.contactEmail,
          },
        ],
      }),
    },
  ],
})
</script>

<template>
  <LandingPage />
</template>
