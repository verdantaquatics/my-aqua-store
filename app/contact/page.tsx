import { getPublicSettings } from '@/utils/settings'
import ContactPageClient from '@/components/ContactPageClient'
import type { Metadata } from 'next'
import { buildPageMetadata } from '@/utils/seo'

// Cached and served from the CDN; refreshed hourly and on settings changes
export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings()
  return buildPageMetadata({
    title: 'Contact Us',
    description: `Get in touch with ${settings.store_name} by phone, WhatsApp or email. We are here to help with your orders and questions.`,
    path: '/contact',
    storeName: settings.store_name,
    image: settings.logo_url
  })
}

export default function ContactPage() {
  return <ContactPageClient />
}
