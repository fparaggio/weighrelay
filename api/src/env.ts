export interface Env {
  DB: D1Database
  /** Comma-separated list of origins allowed to submit, e.g. "https://weighrelay.com,https://www.weighrelay.com". */
  ALLOWED_ORIGINS?: string
  /** Signups submitted faster than this after page load are stored as spam. */
  MIN_SUBMIT_MS?: string
  ADMIN_USER?: string
  ADMIN_PASSWORD?: string
  /** Secret used to pseudonymise IPs for rate limiting. */
  IP_HASH_SALT?: string
  /** When set, signups must carry a valid Cloudflare Turnstile token. */
  TURNSTILE_SECRET_KEY?: string
}
