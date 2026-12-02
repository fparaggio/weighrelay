<script setup lang="ts">
const { experiment } = useExperiment()
const { bannerOpen } = useConsent()
const { signedUp } = useSurvey()

const heroVisible = ref(true)
const formVisible = ref(false)
let observer: IntersectionObserver | undefined

onMounted(() => {
  const hero = document.getElementById('hero')
  const form = document.getElementById('early-access')
  if (!hero || !form || !('IntersectionObserver' in window)) return
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === hero) heroVisible.value = entry.isIntersecting
      if (entry.target === form) formVisible.value = entry.isIntersecting
    }
  })
  observer.observe(hero)
  observer.observe(form)
})
onBeforeUnmount(() => observer?.disconnect())

const visible = computed(() => !heroVisible.value && !formVisible.value && !bannerOpen.value && !signedUp.value)
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="translate-y-full opacity-0"
    leave-active-class="transition duration-150 ease-in"
    leave-to-class="translate-y-full opacity-0"
  >
    <div
      v-if="visible"
      class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden"
    >
      <CtaLink target="#early-access" :params="{ location: 'sticky' }" class="w-full">{{ experiment.stickyCta }}</CtaLink>
    </div>
  </Transition>
</template>
