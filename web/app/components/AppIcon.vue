<script setup lang="ts">
export type IconName = 'scale' | 'apps' | 'wallet' | 'relay' | 'watch' | 'check' | 'arrow' | 'info' | 'edit'

defineProps<{ name: IconName }>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="name === 'scale'">
      <rect x="3" y="3" width="18" height="18" rx="4.5" />
      <path d="M8 9.5a5 5 0 0 1 8 0" />
      <path d="m12 9.5 1.6-2" />
    </template>
    <template v-else-if="name === 'apps'">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
    </template>
    <template v-else-if="name === 'wallet'">
      <path d="M19 7.5V6a2 2 0 0 0-2-2H5.5A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20H19a2 2 0 0 0 2-2v-2" />
      <path d="M21 9.5h-4.5a2.5 2.5 0 0 0 0 5H21z" />
    </template>
    <template v-else-if="name === 'relay'">
      <path d="M4 8.5h14" />
      <path d="m15 5 3.5 3.5L15 12" />
      <path d="M20 15.5H6" />
      <path d="M9 12 5.5 15.5 9 19" />
    </template>
    <template v-else-if="name === 'watch'">
      <rect x="6" y="6.5" width="12" height="11" rx="3" />
      <path d="m8.5 6.5.6-3.5h5.8l.6 3.5" />
      <path d="m8.5 17.5.6 3.5h5.8l.6-3.5" />
      <path d="M9 12.5h1.5l1-2 1.5 4 1-2H15" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </template>
    <template v-else-if="name === 'arrow'">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </template>
    <template v-else-if="name === 'edit'">
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
    </template>
    <template v-else>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </template>
  </svg>
</template>
