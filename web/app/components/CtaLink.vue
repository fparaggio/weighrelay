<script setup lang="ts">
import type { EventParams } from '@weighrelay/shared'
import { track } from '~/utils/analytics'

const props = withDefaults(
  defineProps<{
    /** In-page target, e.g. "#early-access". */
    target: string
    variant?: 'primary' | 'secondary' | 'plain'
    event?: 'hero_cta_click' | 'cta_click'
    params?: EventParams
  }>(),
  { variant: 'primary', event: 'cta_click', params: () => ({}) },
)

const route = useRoute()
// On landing pages the target section is on the same page; elsewhere link back to the home page.
const onLanding = computed(() => route.meta.landing === true)
const classes = computed(() => (props.variant === 'plain' ? '' : props.variant === 'primary' ? 'btn-primary' : 'btn-secondary'))

function onClick() {
  track(props.event, props.params)
}
</script>

<template>
  <a v-if="onLanding" :href="target" :class="classes" @click="onClick"><slot /></a>
  <NuxtLink v-else :to="`/${target}`" :class="classes" @click="onClick"><slot /></NuxtLink>
</template>
