<script setup lang="ts">
const { experiment, t } = useExperiment()
const consent = useConsent()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-slate-200 bg-slate-50">
    <div class="container-page pt-10 pb-28 text-sm leading-6 text-slate-600 sm:pb-10">
      <div class="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div class="flex items-center gap-2">
          <BrandMark class="size-6" />
          <span class="font-semibold text-slate-900">{{ experiment.product.name }}</span>
        </div>
        <nav aria-label="Legal" class="flex flex-wrap gap-x-5 gap-y-2">
          <NuxtLink to="/privacy/" class="hover:text-slate-900">{{ experiment.footer.privacy }}</NuxtLink>
          <NuxtLink to="/cookies/" class="hover:text-slate-900">{{ experiment.footer.cookies }}</NuxtLink>
          <button v-if="consent.enabled" type="button" class="hover:text-slate-900" @click="consent.openSettings()">
            {{ experiment.footer.cookieSettings }}
          </button>
          <a :href="`mailto:${experiment.legal.contactEmail}`" class="hover:text-slate-900">{{ experiment.footer.contact }}</a>
        </nav>
      </div>
      <p class="mt-6 max-w-3xl">{{ t(experiment.footer.nonAffiliation) }}</p>
      <p class="mt-2 max-w-3xl text-xs text-slate-500">{{ experiment.footer.trademarks }}</p>
      <p class="mt-6 text-xs text-slate-500">© {{ year }} {{ experiment.product.name }}</p>
    </div>
  </footer>
</template>
