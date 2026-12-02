-- WeighRelay validation experiment: survey responses, first-party events and rate-limit buckets.

CREATE TABLE responses (
  id TEXT PRIMARY KEY,                 -- client-generated UUID, one per page view (idempotency key)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  experiment_id TEXT NOT NULL,
  variant TEXT,
  cta_text TEXT,
  status TEXT NOT NULL DEFAULT 'anonymous' CHECK (status IN ('anonymous', 'signup', 'merged', 'spam')),
  merged_into TEXT,                    -- for status = 'merged': id of the signup row with the same email
  last_stage TEXT NOT NULL,
  scale_brand TEXT,
  prefill_brand TEXT,                  -- brand preselected by a /sync/<brand>/ landing page
  scale_model TEXT,
  garmin_device TEXT,
  phone_os TEXT,
  country_selected TEXT,
  workaround TEXT,
  measurements TEXT,                   -- JSON array of option ids
  price_choice TEXT,
  price_amount_cents INTEGER,
  price_currency TEXT,
  price_position INTEGER,              -- 1-based position at which the chosen option was shown
  price_order TEXT,                    -- JSON array: option ids in display order
  email TEXT,
  comment TEXT,
  contact_consent INTEGER NOT NULL DEFAULT 0,
  consent_text_version TEXT,
  signed_up_at TEXT,
  signup_count INTEGER NOT NULL DEFAULT 0,
  channel TEXT NOT NULL,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  click_id_type TEXT,                  -- gclid, gbraid, rdt_cid… (the type only, never the id itself)
  referrer_host TEXT,
  landing_path TEXT NOT NULL,
  geo_country TEXT,                    -- from Cloudflare (CF-IPCountry); the IP itself is never stored
  device_class TEXT,
  accept_language TEXT,
  spam_flags TEXT
);

CREATE UNIQUE INDEX responses_signup_email ON responses (email) WHERE status = 'signup';
CREATE INDEX responses_status_created ON responses (status, created_at);

CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  name TEXT NOT NULL,
  pv_id TEXT NOT NULL,                 -- random per page view, kept in memory only; not linkable to responses
  experiment_id TEXT NOT NULL,
  variant TEXT,
  page_path TEXT NOT NULL,
  channel TEXT NOT NULL,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  geo_country TEXT,
  device_class TEXT,
  params TEXT                          -- small JSON object
);

CREATE INDEX events_ts ON events (ts);

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,                -- route : HMAC(day | IP, IP_HASH_SALT) : window start
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL          -- unix seconds
);

CREATE INDEX rate_limits_expires ON rate_limits (expires_at);
