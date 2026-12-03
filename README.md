# WeighRelay — market validation landing page

A deployable landing page that tests whether Garmin users with a non-Garmin smart scale
(Xiaomi, Renpho, Eufy, Withings, …) want — and would pay for — a utility that moves their weight
and body-composition data into Garmin Connect.

**It's an experiment, not a product launch.** The page says clearly that the product doesn't exist yet,
that compatibility is unverified and that WeighRelay isn't affiliated with Garmin or any scale maker.
It collects a short device survey, a willingness-to-pay answer (€4.99 / €9.99 / €19.99, no payment
taken) and an opt-in email address. Everything is stored server-side with first-touch attribution.

The visual identity uses a dark green frame, warm light surfaces, pill-shaped CTAs and an original
CSS/SVG scale/phone/watch concept scene. It contains no manufacturer screenshots or logos.
**Infrastructure still uses the existing `weighrelay` names and domain defaults.** Confirm the domain,
contact details, legal operator and production credentials before launch; nothing here provisions or
publishes a live service automatically.

---

## 1. Architecture

```
 Google Ads / Reddit / organic                         Cloudflare (check current plan limits)
            │                                  ┌───────────────────────────────────────────┐
            ▼                                  │  Worker  weighrelay-api                   │
 ┌──────────────────────────┐  POST JSON       │   POST /v1/responses  survey + signups    │
 │ Static site (Nuxt 4 SSG) │ ───────────────▶ │   POST /v1/events     cookieless counter  │
 │ GitHub Pages             │  after consent   │   GET  /v1/admin/*.csv  (Basic auth)      │
 │ weighrelay.com           │ ───────────────▶ │   GET  /v1/health                         │
 └──────────────────────────┘                  │            │                              │
            │ only after consent               │            ▼                              │
            ▼                                  │  D1 (SQLite): responses, events,          │
 GA4 · Google Ads · Meta Pixel                 │               rate_limits                 │
                                               └───────────────────────────────────────────┘
```

| Part | Tech | What it does |
|---|---|---|
| `shared/` | TypeScript | Single source of truth: experiment config (all copy, prices, brands, CTAs), attribution/channel rules, payload validation, CSV encoding, event names. Used by both the site and the API. |
| `web/` | Nuxt 4 (static generation), Vue 3, Tailwind CSS 4 | Landing page, brand pages `/sync/<brand>/`, legal pages, consent banner, analytics loader. Built to static HTML/JS/CSS with a self-hosted font and original inline SVG. |
| `api/` | Cloudflare Worker + D1 | Validates and stores submissions, dedupes, spam/rate limiting, protected CSV export. |

**Why this stack:** the site is static, so it's fast and cheap, works on GitHub Pages, and has no server to
keep alive. The Worker accesses D1 through its private binding; there is no public database URL.
Reading responses requires authenticated CSV access or authorized Cloudflare tooling. Exports contain
personal data: keep them private and delete them according to your retention policy.

Performance is verified on the generated production build, not the development server. See the
verification section below for measured results; lab scores do not guarantee field Core Web Vitals.

### Repository layout

```
shared/src/experiment.config.ts   ← edit copy, prices, brands, CTAs here
shared/src/attribution.ts         UTM/click-id capture and channel classification
shared/src/validation.ts          payload schema (shared by browser and API)
api/src/                          Worker: responses.ts, events.ts, admin.ts, security.ts
api/migrations/                  D1 schema and additive migrations (including problem_signal)
web/app/                          Nuxt app (pages, components, composables, utils/analytics.ts)
web/tests/e2e/                    Playwright end-to-end tests
.github/workflows/                ci.yml, deploy-pages.yml, deploy-api.yml
```

---

## 2. Running it locally

Requires **Node ≥ 24.15** (see `.nvmrc`).

```bash
npm ci
cp api/.dev.vars.example api/.dev.vars          # local API secrets
npm run db:migrate:local -w api                  # create the local D1 database
npm run dev:api                                  # API on http://localhost:8787
npm run dev:web                                  # site on http://localhost:3000 (second terminal)
```

Useful commands:

| Command | What it runs |
|---|---|
| `npm test` | Unit tests for `shared/` and the API Worker (in the real `workerd` runtime) |
| `npm run typecheck` | `tsc` for shared + api, `vue-tsc` for the site |
| `npm run test:e2e` | Playwright: builds the site, starts the Worker with fresh local D1, then checks persistence, CSV, consent, failed-save retries, price-edit races, brand pages, mobile layout and hydration (first time only: `npx playwright install chromium` in `web/`) |
| `NUXT_PUBLIC_API_BASE=… npm run generate` | Static build into `web/.output/public` |
| `npm run preview -w web` | Serves the build like GitHub Pages does (trailing-slash redirects, 404 page, gzip) |
| `node web/scripts/render-images.mjs` | Re-renders `og.png` and `apple-touch-icon.png` from the config |

> **WSL users:** npm workspaces need symlinks. On a Windows-mounted drive (`/mnt/c`, `/mnt/d`)
> `npm ci` fails with `EPERM … symlink`. Clone into the Linux filesystem (e.g. `~/src/weighrelay`) instead.

Additional consent configurations (from `web/`; tracker requests in tests are intercepted):

```bash
E2E_TRACKERS=off npx playwright test consent.spec.ts --grep first-party-only
E2E_TRACKERS=off E2E_ANALYTICS=off npx playwright test consent.spec.ts --grep first-party-only
```

### Verification of this implementation

- Shared unit tests: **42 passed**. Worker/D1 tests: **16 passed**.
- Typechecks and static generation: **passed**.
- Default Playwright suite: **20 passed**; the no-vendor configuration test is intentionally skipped there
  and was run separately with first-party analytics enabled and disabled: **both passed**. CI runs all three configurations.
- Browser signup with analytics rejected: persisted with device answers, price, problem signal and UTMs.
  Stopping and restarting the local Worker against the same D1 produced a **byte-identical authenticated
  CSV export**. Missing and incorrect admin credentials both returned **401**, with no response data.
- Responsive checks: 360, 390, 768 and 1440 CSS pixels, including short-height mobile and reduced motion;
  no horizontal overflow. Actual desktop and mobile renders were visually reviewed.
- Lighthouse 12, local production build with the local API available:

  | Profile | Performance | Accessibility | Best practices | SEO | LCP | CLS |
  |---|---:|---:|---:|---:|---:|---:|
  | Mobile | 98 | 100 | 100 | 100 | 2.0 s | 0 |
  | Desktop | 100 | 100 | 100 | 100 | 0.5 s | 0 |

These are local results with synthetic data, not evidence of live deployment or delivery to real ad
accounts. Complete the production smoke test in §7.3 before sending traffic. Test the under-one-minute
survey goal with real users; automated test duration is not a usability measurement.

---

## 3. Changing the experiment

Marketing copy, headlines, prices, brands, CTA text, survey options and consent copy live in
[`shared/src/experiment.config.ts`](shared/src/experiment.config.ts). Policy templates and illustrative
device-screen labels live in their respective Vue components.

| To change… | Edit |
|---|---|
| Headline, subtitle, CTA text | `hero.*` (`{heroPrice}` is filled in automatically, e.g. "€9.99") |
| Prices | `pricing.paidOptions` (amount in cents), `pricing.currency`, `pricing.locale`; `pricing.heroAnchorOptionId` picks the price shown in the hero CTA |
| Randomised price order | `pricing.randomizePaidOrder` (the free and "wouldn't use" options always come last) |
| Scale brands / brand landing pages | `compatibility.options.scaleBrands`. A brand with a `landingPage` block gets a prerendered `/sync/<id>/` page with that brand preselected (good for ad groups). |
| Garmin devices, phones, workarounds, measurements | `compatibility.options.*` |
| Optional problem question | `compatibility.labels.problemSignal` and `compatibility.options.problemSignals`; stored IDs are `yes`, `somewhat`, `no` |
| Product name | `product.name` (used through `{product}` placeholders) |
| Legal operator details | `legal.*`; operator name and address are configured. Verify these details and confirm the contact mailbox is active before launch. |
| A/B test version | `experimentId` and `variant` are stored with every response and event |

Most option IDs are format-validated (slug/length), not checked against the frontend option lists.
Copy/price/brand-list changes only need a site rebuild. Changing the data contract, such as the allowed
problem-signal IDs, requires coordinated API and frontend deployment. Apply additive migrations first.
Old records are retained; use `experiment_id`/`variant` when analyzing exported responses.

The public name is WeighRelay; package names, consent storage key `wr_consent`, Worker/database
names and domain defaults are intentionally retained. This avoids destructive infrastructure changes.

---

## 4. Environment variables

### Site build (`web/`): GitHub repository **variables**

All of these are public; they end up in the page source. A tracker with an empty ID is never loaded.
For local builds, copy [`web/.env.example`](web/.env.example) to `web/.env`.

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `NUXT_PUBLIC_API_BASE` | **yes** | `https://api.weighrelay.com` | API Worker URL (the build fails without it) |
| `NUXT_PUBLIC_SITE_URL` | recommended | `https://weighrelay.com` | Canonical URLs, Open Graph, sitemap (default `https://weighrelay.com`) |
| `NUXT_PUBLIC_GA4_ID` | no | `G-XXXXXXXXXX` | GA4 measurement ID |
| `NUXT_PUBLIC_GADS_ID` | no | `AW-123456789` | Google Ads tag ID |
| `NUXT_PUBLIC_GADS_SIGNUP_LABEL` | no | `AbCdEfGhIjK` | Conversion label for **email signup** (primary conversion) |
| `NUXT_PUBLIC_GADS_PRICE_LABEL` | no | `LmNoPqRsTuV` | Conversion label for **price answer** (secondary) |
| `NUXT_PUBLIC_META_PIXEL_ID` | no | `123456789012345` | Meta Pixel (`PageView` and `Lead` on signup) |
| `NUXT_PUBLIC_TURNSTILE_SITE_KEY` | no | `0x4AAAA…` | Cloudflare Turnstile bot check on signup |
| `NUXT_PUBLIC_FIRST_PARTY_ANALYTICS` | no | `consent` | First-party counter: `consent` (default) or `off`. Legacy `always` is rejected at build time; update any existing deployment variable. |

### API (`api/`): Worker vars and secrets

| Name | Kind | Purpose |
|---|---|---|
| `ALLOWED_ORIGINS` | var in `api/wrangler.jsonc` | Comma-separated origins allowed to submit (default `https://weighrelay.com,https://www.weighrelay.com`) |
| `MIN_SUBMIT_MS` | var in `api/wrangler.jsonc` | Signups sent sooner than this after page load are stored as spam (default 3000) |
| `ADMIN_USER` | **secret** | Username for the CSV export |
| `ADMIN_PASSWORD` | **secret** | Password for the CSV export, **at least 12 characters** (otherwise admin returns 503) |
| `IP_HASH_SALT` | **secret**, required in production | Random string used to pseudonymise IPs for rate limiting (`openssl rand -hex 32`) |
| `TURNSTILE_SECRET_KEY` | secret, optional | When set, every signup must pass Turnstile |

Set secrets with `npx wrangler secret put <NAME>` from `api/`. Locally, they go in `api/.dev.vars`.
The `DB` binding and real `database_id` must also be set in `api/wrangler.jsonc`; they are not browser
environment variables. Turnstile requires both its public site key and private Worker secret.

### GitHub Actions (deploy workflows)

| Name | Kind | Used by |
|---|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | repository variable | `deploy-api.yml` (the workflow is skipped while unset) |
| `CLOUDFLARE_API_TOKEN` | repository secret | `deploy-api.yml`; token with *Workers Scripts: Edit* and *D1: Edit* |
| `NUXT_PUBLIC_*` (above) | repository variables | `deploy-pages.yml` (skipped while `NUXT_PUBLIC_API_BASE` is unset) |

---

## 5. Data: what is stored, and how to export it

### Storage (Cloudflare D1)

| Table | One row per | Contents |
|---|---|---|
| `responses` | page visit that answered anything | Survey answers, price choice and the order/position it was shown in, email + consent (if signed up), comment, first-touch attribution (channel, `utm_*`, click-id **type**, referrer host, landing path, brand page), Cloudflare country, device class, experiment ID/variant, CTA text, status |
| `events` | tracked event (cookieless counter) | Event name, a random per-page-view ID (memory only, never linkable to a response), page, channel, `utm_source/medium/campaign`, country, device class |
| `rate_limits` | client × time window | HMAC of (day, IP); purged automatically |

How a response is saved:

- **Partial answers are saved anonymously** as visitors progress: after the device step, after the price
  answer, then on signup. You can see drop-off even for people who never leave an email.
- **Problem signal:** an optional Yes / Somewhat / No answer is stored as nullable `problem_signal`
  and appears in both response and summary exports. Earlier records remain null after migration.
- **Save integrity:** device completion waits for storage; price changes save immediately in a serialized
  queue. Failed saves show a retry without discarding answers. The saved-price conversion fires only
  after acknowledgement, never on a failed request.
- **Idempotent:** the browser creates one ID per page view and every save upserts the same row.
- **Dedupe:** one `signup` row per email (unique index). Signing up again with the same email updates that
  row with the newest answers, and the duplicate visit is kept as `merged` with `merged_into` pointing to it.
- **Spam protection:** a hidden honeypot field, a minimum time-to-submit (`MIN_SUBMIT_MS`), per-IP rate
  limits (60 saves / 10 min, 600 events / 10 min), a strict origin allow-list, payload size and schema
  validation, optional Turnstile. Spam is stored as `spam` with `spam_flags` (so you can audit it), but the
  API still answers `{ok:true}`. That means bots learn nothing, and nobody can probe whether an email is
  already on the list.
- **Email validation:** syntax plus common-typo suggestions in the browser ("did you mean gmail.com?"),
  and strict validation on the server.
- **Privacy:** no IP addresses are stored, and no ad click IDs (only *which kind* of click id was present).
  The admin export is the only way to read the data.

### Export (CSV, protected)

All admin endpoints use HTTP Basic auth (`ADMIN_USER` / `ADMIN_PASSWORD`). Ten failed attempts block that
client for 15 minutes. Responses are `no-store`, and the Worker's `robots.txt` disallows everything.
Use HTTPS. Authentication, not `robots.txt` or CORS, protects the exports. The route is network-reachable
but returns no submission data without credentials; private-network-only administration is not included.

```bash
API=https://api.weighrelay.com
# Email signups (the main conversion); UTF-8 with BOM, opens directly in Excel / Google Sheets
curl -u "admin:$ADMIN_PASSWORD" "$API/v1/admin/responses.csv" -o signups.csv
# Every real respondent, including anonymous partial answers
curl -u "admin:$ADMIN_PASSWORD" "$API/v1/admin/responses.csv?include=responses" -o responses.csv
# Other filters: include=spam | include=all ; date filter: &since=2026-12-01
# Funnel counts per day × event × channel × country × page
curl -u "admin:$ADMIN_PASSWORD" "$API/v1/admin/events.csv" -o events-daily.csv
curl -u "admin:$ADMIN_PASSWORD" "$API/v1/admin/events.csv?mode=raw" -o events-raw.csv
# One-file overview: funnel + breakdowns by channel, brand, Garmin device, phone OS, price,
# workaround, country, measurement, campaign, and channel × price
curl -u "admin:$ADMIN_PASSWORD" "$API/v1/admin/summary.csv?since=2026-12-01" -o summary.csv
```

Arrays (measurements, price order) are `;`-separated in the CSV.

Direct SQL, if you prefer:

```bash
cd api
npx wrangler d1 execute DB --remote --command "SELECT scale_brand, COUNT(*) FROM responses WHERE status='signup' GROUP BY 1"
# Delete one person's data (GDPR request):
npx wrangler d1 execute DB --remote --command "DELETE FROM responses WHERE email = 'person@example.com' OR merged_into IN (SELECT id FROM responses WHERE email = 'person@example.com')"
# Full backup:
npx wrangler d1 export DB --remote --output backup.sql
```

---

## 6. Analytics, consent and attribution

### Events

| Event | Fired when |
|---|---|
| `page_view` | Page load (and client-side navigation) |
| `hero_cta_click` / `cta_click` | Hero CTA / any later CTA (with `location` and `cta`) |
| `compatibility_section_view` / `pricing_section_view` | Section is 30% visible (once per page view) |
| `compatibility_form_start` | First interaction with the device step |
| `compatibility_form_submit` | Device step persisted (`scale_brand`, `garmin_device`, `phone_os`) |
| `price_option_selected` | Price answer picked (`price_option`, `price_position`, `price_amount`, `currency`) |
| `pricing_response_saved` | First successfully saved pricing response per page lifecycle; **secondary conversion**, with the same price parameters |
| `email_form_start` | First interaction with the signup step |
| `email_signup` | Signup stored successfully (**primary conversion**) |
| `scroll_50` / `scroll_90` | Scroll depth (once per page view) |
| `consent_choice` | Choice saved with Analytics consent (first-party only; rejection itself is not tracked) |

Each event goes to up to three places:
1. **The first-party counter** (`/v1/events`): only after Analytics consent. It uses a random, in-memory
   page-view identifier, not a cookie or cross-visit identifier. Set `NUXT_PUBLIC_FIRST_PARTY_ANALYTICS=off`
   to disable it. On consent it counts the current page view once, without replaying earlier interactions.
2. **GA4**: only after *analytics* consent.
3. **Google Ads / Meta**: only after *advertising* consent. Ads gets two conversions, `email_signup`
   (signup label) and the first `pricing_response_saved` per page lifecycle (price label). Meta gets
   `PageView` and `Lead`.

**Consent:** no non-essential first-party analytics request or third-party tracking script/cookie/request
is made before consent. The banner works even without any vendor IDs. "Reject all" is as
prominent as "Accept all", and the choice is stored in `localStorage` (`wr_consent`). Google Consent Mode v2
defaults are set to *denied* before gtag loads. Withdrawing consent (footer → *Cookie settings*) deletes
`_ga*`, `_gcl*` and `_fbp` cookies and reloads the page. All of this is covered by the E2E tests.
Survey submissions still work after rejection. Optional Turnstile is essential bot protection, not
analytics; when enabled it loads upon interaction with the email form.

### Attribution and channels

On landing, the page captures `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`,
the click-id type (`gclid`, `gbraid`, `wbraid`, `rdt_cid`, `msclkid`, `fbclid`, `ttclid`), the referrer
host and the landing path. They're saved with every response and classified into a `channel`:

| Channel | Rule (first match wins) |
|---|---|
| `google_ads` | `gclid`/`gbraid`/`wbraid` present, or `utm_source=google` with a paid medium (`cpc`, `ppc`, `paid_search`, …) |
| `reddit_ads` | `rdt_cid`, or a `utm_source` containing `reddit` with a paid medium (`cpc`, `paid_social`, …) |
| `reddit` | `utm_source` containing `reddit`, or a reddit.com referrer (organic posts) |
| `other_paid`, `email`, `social`, `other` | Other UTM / click-id combinations |
| `organic_search` | Referrer is a search engine (Google, Bing, DuckDuckGo, …) |
| `referral` | Any other external referrer |
| `direct` | No UTMs, no click id, no referrer |

Recommended tagging:

- **Google Ads** (account-level *Final URL suffix*):
  `utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_term={keyword}&utm_content={creative}`
  (auto-tagging `gclid` alone is enough to classify `google_ads`).
- **Reddit Ads:** `utm_source=reddit&utm_medium=paid_social&utm_campaign=<name>`
- **Your own Reddit posts:** `utm_source=reddit&utm_medium=social&utm_campaign=<subreddit>`
  (or no tags; the referrer is enough)

### Setting up GA4

1. In GA4: *Admin → Data streams → Add stream → Web*, enter your domain, then copy the **Measurement ID** (`G-…`).
2. Set the repository variable `NUXT_PUBLIC_GA4_ID` and re-run *Deploy site*.
3. In *Admin → Events*, mark **`email_signup`** as a *key event*. Optionally also mark `pricing_response_saved`,
   not the unsaved `price_option_selected` interaction.
4. Optional custom dimensions (*Admin → Custom definitions*, event scope): `scale_brand`, `garmin_device`,
   `phone_os`, `price_option`, `location`.
5. Check it: open the site, choose *Accept all*, and watch *Reports → Realtime* (or *Admin → DebugView*
   with the Tag Assistant extension).

The page sends `page_view` itself (`send_page_view: false` in the config), so landing-page UTMs and
`gclid` are reported correctly even though consent is given after landing.

### Setting up Google Ads conversion tracking

1. *Goals → Conversions → New conversion action → Website → Add a conversion action manually*.
   - **"Early access signup"**: category *Sign-up*, value *don't use a value* (or a fixed value), count *One*.
   - **"Price answer"** (optional, secondary): category *Other*, count *One*, set as **secondary** so it doesn't drive bidding.
2. For each one choose *Use Google tag*, then *Event snippet*. In `send_to: 'AW-123456789/AbCdEfGhIjK'`
   the part before the slash is `NUXT_PUBLIC_GADS_ID` and the part after it is the label
   (`NUXT_PUBLIC_GADS_SIGNUP_LABEL` / `NUXT_PUBLIC_GADS_PRICE_LABEL`).
3. Keep **auto-tagging** on (*Admin → Account settings*). Linking GA4 to Google Ads and importing
   `email_signup` from GA4 is an alternative; use one or the other as the *primary* action, not both.
4. In the EU you must use Consent Mode for Ads measurement; it's already implemented (v2 signals:
   `ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`).

> Ad platforms only see consenting visitors. For decisions, use the **API CSV export**: it counts every
> signup with its attribution, whatever the cookie choice.

---

## 7. Deployment

### 7.1 API (Cloudflare Worker + D1)

```bash
cd api
npx wrangler login
npx wrangler d1 create weighrelay           # only if the database has not already been created
npx wrangler d1 migrations apply DB --remote # safe to rerun; applies pending migrations only
npx wrangler secret put ADMIN_USER
npx wrangler secret put ADMIN_PASSWORD      # ≥ 12 characters
npx wrangler secret put IP_HASH_SALT        # set once; e.g. openssl rand -hex 32
npx wrangler deploy                         # api.weighrelay.com
curl https://api.weighrelay.com/v1/health   # → {"ok":true}
```

- If the site won't be at `https://weighrelay.com`, update `ALLOWED_ORIGINS` in `api/wrangler.jsonc`
  (for GitHub's default domain, add `https://<user>.github.io`).
- The production D1 database and migrations are already configured; its ID is in `api/wrangler.jsonc`.
  The Worker is deployed at `https://api.weighrelay.com`. Set `ADMIN_USER` and `ADMIN_PASSWORD`
  before using protected CSV exports; without them, admin endpoints return `503`.
- Later deploys are automatic: set the repo variable `CLOUDFLARE_ACCOUNT_ID` and secret
  `CLOUDFLARE_API_TOKEN`. The *Deploy API* workflow tests, migrates and deploys on every push that
  touches `api/` or `shared/`.

### 7.2 Site (GitHub Pages)

1. *Settings → Pages → Build and deployment → Source: **GitHub Actions***.
2. *Settings → Secrets and variables → Actions → Variables*: add `NUXT_PUBLIC_API_BASE` (the Worker URL),
   `NUXT_PUBLIC_SITE_URL`, and any tracker IDs.
3. *Actions → Deploy site (GitHub Pages) → Run workflow* (it also runs on every push to `main`).
4. Custom domain: *Settings → Pages → Custom domain* → `weighrelay.com`, then *Enforce HTTPS*. At your
   DNS provider, add the four GitHub Pages `A` records (185.199.108–111.153) for the apex, and a `CNAME`
   from `www` to `<user>.github.io`.

The site must be served from the root of a domain (a custom domain or `<user>.github.io`), not a
sub-path such as `<user>.github.io/weighrelay/`.

**Private repository:** GitHub Pages on a private repo needs a paid plan (Pro/Team). On the free plan,
either make the repo public (nothing secret is in it) or host the same `web/.output/public` folder on
**Cloudflare Workers static assets / Pages** (`npx wrangler pages deploy web/.output/public --project-name weighrelay`),
on Netlify, or anywhere that serves static files.

### 7.3 Before you send traffic

- [ ] Verify the configured `legal.operatorName` / `operatorAddress`; confirm `contactEmail` works.
- [ ] Have the Privacy Policy and Cookie Policy reviewed for your jurisdiction (they're templates).
- [ ] Submit a test signup on the live site, then download `responses.csv` and check the row.
- [ ] Accept cookies, then check GA4 Realtime and the Google Ads conversion status (*Tag Assistant*).
- [ ] Add the site to Google Search Console and submit `/sitemap.xml`.

---

## 8. 14-day validation checklist

**Before day 1**
- [ ] Define a minimum sample, acceptable cost per valid signup, paid-interest threshold and go/pivot/stop
      criteria before looking at results. These are business hypotheses, not universal market benchmarks.
- [ ] Keep consented funnel metrics separate from all stored responses. Never divide all signups by
      consented page views and call that overall conversion. For paid acquisition, separately report
      valid attributed signups / platform clicks as a click-to-lead ratio.
- [ ] Google Ads: search campaign(s) on high-intent keywords ("sync xiaomi scale to garmin", "renpho garmin connect",
      "import weight garmin connect", "garmin index alternative"), phrase/exact match. Point each brand ad group
      at its `/sync/<brand>/` page. Turn off Display/Search partners. Set an explicitly approved spending cap.
- [ ] Optional: one Reddit Ads campaign, and/or genuine posts in r/Garmin, r/Renpho, r/Xiaomi (follow sub rules).
- [ ] Check tracking end to end (§7.3); confirm the `channel` column says `google_ads` for an ad click.

**Days 1–3: sanity**
- [ ] Each day: download `summary.csv`. Check spam (`include=spam`), search-term relevance in Google Ads,
      and mobile vs desktop drop-off.
- [ ] Fix copy or broken flows only. Don't change prices or the offer mid-test.

**Days 4–10: run**
- [ ] Hold settings steady. Pause keywords with lots of clicks and zero signups; add negatives (e.g. "index s2 review").
- [ ] Look at the comments field and at scale models for unexpected setups.
- [ ] If you change the copy, bump `experimentId`/`variant` so the data splits cleanly.

**Days 11–14: decide**
- [ ] Export `responses.csv?include=responses`, `events.csv` and `summary.csv`.
- [ ] Answer the seven questions: Yes/Somewhat/No problem signal among respondents (include unanswered),
      top scale brands/models, Garmin families, Android vs iPhone, valid email signups, and price preferences.
      Report €9.99 exactly and €9.99+ separately, divided by valid price respondents, not just signups.
      Keep free-only and would-not-use separate, and compare `price_position`.
- [ ] Compare countries using selected country and inferred `geo_country` separately; report missing values.
      Filter raw response/event CSVs by experiment/version before comparisons; summary CSV spans all versions.
- [ ] Compare channels: Google Ads vs Reddit vs organic, on conversion rate *and* paid-answer rate.
- [ ] Decide go / pivot / stop against the thresholds you wrote down. Before building, prototype the riskiest
      technical piece (writing body composition to Garmin Connect) for the top 1–2 scale brands.
- [ ] Email the list only about what they opted into (early access / compatibility news), and honour deletions.

This is a self-selected sample and stated willingness to pay, not proof of paid demand. The €9.99 hero CTA
anchors responses; shuffling paid options mitigates order bias but not anchoring. Report sample sizes and
uncertainty. Email deduplication is global: a returning subscriber updates the original record and is not
a new unique signup; retain that distinction when interpreting different experiments.

---

## 9. Honesty, legal and research notes

- Not affiliated with Garmin or any scale manufacturer. No Garmin logos are used; brand names appear only
  to describe compatibility (footer disclaimer and FAQ).
- The page never claims the product exists, and the "how it would work" visual is labelled as a concept.
  There are no testimonials, user counts or screenshots.
- **Garmin Connect write access is unproven.** Validate the technical path and permissions before
  promising support for any scale or body-composition metric.
- **Check existing integrations before reading the results.** Some scale ecosystems (Withings in
  particular) may already offer a native or third-party route into Garmin Connect. Demand from those
  users means something different.
- The first-party counter requires consent even though it does not use cookies. Policies are templates
  requiring review for your operator, processors and markets, not a guarantee of GDPR compliance.
- The country field is *suggested* from the browser language (listed first), never preselected, so the
  answer stays a real answer. Cloudflare's IP country is recorded separately as `geo_country`.
