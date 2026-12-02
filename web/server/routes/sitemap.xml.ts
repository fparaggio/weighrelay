import { experiment } from '@weighrelay/shared'

export default defineEventHandler((event) => {
  const siteUrl = useRuntimeConfig(event).public.siteUrl.replace(/\/+$/, '')
  const brandPaths = experiment.compatibility.options.scaleBrands.filter((b) => b.landingPage).map((b) => `/sync/${b.id}/`)
  const paths = ['/', ...brandPaths, '/privacy/', '/cookies/']
  const urls = paths.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`).join('\n')
  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
})
