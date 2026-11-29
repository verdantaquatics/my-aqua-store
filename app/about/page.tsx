import { getPublicSettings } from '@/utils/settings'
import AboutPageClient from '@/components/AboutPageClient'
import type { Metadata } from 'next'
import { buildPageMetadata, truncateText } from '@/utils/seo'
import { htmlToPlainText } from '@/utils/product-columns'

// Cached and served from the CDN; refreshed hourly and on settings changes
export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings()
  return buildPageMetadata({
    title: 'About Us',
    description: truncateText(htmlToPlainText(settings.about_story || '')) || `Learn more about ${settings.store_name}, our story and our mission.`,
    path: '/about',
    storeName: settings.store_name,
    image: settings.logo_url
  })
}

export default function AboutPage() {
  return <AboutPageClient />
}
