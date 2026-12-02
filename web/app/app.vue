<template>
  <div class="flex min-h-dvh flex-col">
    <a
      href="#main"
      class="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold text-accent-800 shadow focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >Skip to content</a
    >
    <SiteHeader />
    <main id="main" class="flex-1" tabindex="-1">
      <NuxtPage />
    </main>
    <SiteFooter />
    <ConsentBanner />
    <NuxtRouteAnnouncer />
  </div>
</template>
