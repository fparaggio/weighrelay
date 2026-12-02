<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const { experiment } = useExperiment()
const notFound = computed(() => props.error.statusCode === 404)

useSeoMeta({ title: notFound.value ? `Page not found | ${experiment.product.name}` : `Error | ${experiment.product.name}`, robots: 'noindex' })

function home() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <SiteHeader />
    <main id="main" class="container-page flex flex-1 flex-col items-start justify-center py-20">
      <p class="eyebrow">{{ error.statusCode }}</p>
      <h1 class="mt-2 text-3xl font-bold tracking-tight text-slate-950">
        {{ notFound ? 'This page doesn’t exist.' : 'Something went wrong.' }}
      </h1>
      <button type="button" class="btn-primary mt-8" @click="home">Go to the home page</button>
    </main>
    <SiteFooter />
  </div>
</template>
