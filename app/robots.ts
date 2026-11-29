import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/utils/site'

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl()
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Private pages (checkout, account, invoices, orders) carry a noindex tag instead,
        // so crawlers can still read that tag.
        disallow: ['/stradmn', '/api/', '/auth/']
      }
    ],
    sitemap: `${site}/sitemap.xml`,
    host: site
  }
}
