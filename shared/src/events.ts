export const TRACKED_EVENTS = [
  'page_view',
  'hero_cta_click',
  'cta_click',
  'compatibility_section_view',
  'compatibility_form_start',
  'compatibility_form_submit',
  'pricing_section_view',
  'price_option_selected',
  'pricing_response_saved',
  'email_form_start',
  'email_signup',
  'scroll_50',
  'scroll_90',
  'consent_choice',
] as const

export type TrackedEvent = (typeof TRACKED_EVENTS)[number]

export type EventParams = Record<string, string | number | boolean>

export function isTrackedEvent(name: unknown): name is TrackedEvent {
  return typeof name === 'string' && (TRACKED_EVENTS as readonly string[]).includes(name)
}
