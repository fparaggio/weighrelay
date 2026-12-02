// Renders public/og.png (1200×630) and public/apple-touch-icon.png (180×180) from the experiment config.
// Usage (from web/): node scripts/render-images.mjs   — requires the Playwright Chromium browser.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { experiment } from '../../shared/src/experiment.config.ts'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))
const font = (await readFile(`${publicDir}fonts/inter-latin-wght-normal.woff2`)).toString('base64')
const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const mark = (size, radius) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}">
  <rect width="32" height="32" rx="${radius}" fill="#0f766e"/>
  <path d="M6.5 17.5h4l2.2-5.5 3.6 9 2.4-6h6.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="m22.5 12 3 3-3 3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`

const trend = [79.6, 79.4, 79.5, 79.2, 79.3, 79.0, 78.9, 79.1, 78.8, 78.7, 78.9, 78.6, 78.5, 78.6, 78.4]
const [w, h] = [360, 70]
const [lo, hi] = [Math.min(...trend) - 0.2, Math.max(...trend) + 0.2]
const pts = trend.map((v, i) => [(i / (trend.length - 1)) * w, h - ((v - lo) / (hi - lo)) * h])
const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
const [lx, ly] = pts.at(-1)

const css = `
@font-face { font-family: Inter; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, sans-serif; color: #020617; -webkit-font-smoothing: antialiased; }
`

const og = `<!doctype html><html><head><style>${css}
.page { width: 1200px; height: 630px; background: #fff; display: flex; gap: 56px; padding: 64px 72px; position: relative; }
.page::after { content: ''; position: absolute; inset: auto 0 0 0; height: 10px; background: #0f766e; }
.left { flex: 1 1 0; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 14px; font-size: 30px; font-weight: 700; letter-spacing: -0.02em; }
h1 { margin-top: 44px; font-size: 60px; line-height: 1.06; font-weight: 800; letter-spacing: -0.035em; }
h1 span { color: #0f766e; }
p { margin-top: 22px; font-size: 23px; line-height: 1.4; color: #475569; }
.chip { margin-top: auto; align-self: flex-start; font-size: 19px; font-weight: 600; color: #115e59; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 999px; padding: 9px 18px; }
.right { width: 410px; display: flex; flex-direction: column; justify-content: center; gap: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 30px; padding: 22px; }
.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 20px 22px; box-shadow: 0 1px 2px rgb(15 23 42 / 0.06); }
.label { font-size: 17px; font-weight: 500; color: #64748b; display: flex; justify-content: space-between; align-items: center; }
.weight { margin-top: 8px; font-size: 52px; font-weight: 800; letter-spacing: -0.03em; }
.weight small { font-size: 22px; font-weight: 500; color: #64748b; margin-left: 6px; letter-spacing: 0; }
.relay { align-self: center; font-size: 16px; font-weight: 700; color: #115e59; background: #fff; border: 1px solid #99f6e4; border-radius: 999px; padding: 6px 16px; }
.ok { font-size: 14px; font-weight: 700; color: #115e59; background: #f0fdfa; border-radius: 999px; padding: 3px 10px; }
.caption { text-align: center; font-size: 13px; color: #64748b; }
</style></head><body><div class="page">
  <div class="left">
    <div class="brand">${mark(44, 9)} ${escape(experiment.product.name)}</div>
    <h1>Your smart scale.<br>Your Garmin.<br><span>Finally in sync.</span></h1>
    <p>Weight and body composition from Xiaomi, Renpho, Eufy, Withings and other scales — in Garmin Connect.</p>
    <div class="chip">Concept in validation · Early access list open</div>
  </div>
  <div class="right">
    <div class="card">
      <div class="label">Your smart scale <span>07:12</span></div>
      <div class="weight">78.4<small>kg</small></div>
    </div>
    <div class="relay">→ ${escape(experiment.product.name)} →</div>
    <div class="card">
      <div class="label">Garmin Connect <span class="ok">✓ 78.4 kg</span></div>
      <svg viewBox="-4 -6 ${w + 8} ${h + 12}" width="100%" style="margin-top:14px;overflow:visible">
        <path d="${line} L${w} ${h} L0 ${h} Z" fill="#14b8a6" fill-opacity="0.12"/>
        <path d="${line}" fill="none" stroke="#0f766e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${lx}" cy="${ly}" r="5" fill="#fff" stroke="#0f766e" stroke-width="3"/>
      </svg>
    </div>
    <div class="caption">${escape(experiment.hero.visualCaption)}</div>
  </div>
</div></body></html>`

// iOS applies its own rounded mask, so the touch icon is a full-bleed square.
const icon = `<!doctype html><html><head><style>${css} svg { display: block; }</style></head><body>${mark(180, 0)}</body></html>`

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  await page.setViewportSize({ width: 1200, height: 630 })
  await page.setContent(og)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `${publicDir}og.png`, clip: { x: 0, y: 0, width: 1200, height: 630 } })

  await page.setViewportSize({ width: 180, height: 180 })
  await page.setContent(icon)
  await page.screenshot({ path: `${publicDir}apple-touch-icon.png`, clip: { x: 0, y: 0, width: 180, height: 180 } })
} finally {
  await browser.close()
}
console.log('Wrote public/og.png and public/apple-touch-icon.png')
