import type { TrackedEvent } from '@weighrelay/shared'
import type { Ref } from 'vue'
import { trackOncePerPage } from '~/utils/analytics'

/** Fires `event` the first time `target` is at least 30% visible during the current page view. */
export function useSectionView(target: Ref<HTMLElement | null | undefined>, event: TrackedEvent) {
  let observer: IntersectionObserver | undefined
  onMounted(() => {
    if (!target.value || !('IntersectionObserver' in window)) return
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          trackOncePerPage(event)
          observer?.disconnect()
        }
      },
      { threshold: 0.3 },
    )
    observer.observe(target.value)
  })
  onBeforeUnmount(() => observer?.disconnect())
}
