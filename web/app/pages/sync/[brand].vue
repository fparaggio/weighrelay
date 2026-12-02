<script setup lang="ts">
const { experiment, t } = useExperiment()
const route = useRoute()
const id = String(route.params.brand ?? '')
const brand = experiment.compatibility.options.scaleBrands.find((b) => b.id === id && b.landingPage)
if (!brand?.landingPage) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}
const page = brand.landingPage

definePageMeta({ landing: true })
usePageSeo({ title: page.seoTitle, description: page.seoDescription, path: `/sync/${brand.id}/` })
useSurvey().setPrefillBrand(brand.id)

const vars = { brand: brand.label }
</script>

<template>
  <LandingPage :headline="t(page.headline, vars)" :subtitle="t(page.subtitle, vars)" />
</template>
