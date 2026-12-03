import { createAdminClient } from '@/utils/supabase/server'
import { toListingProducts } from '@/utils/product-columns'
import { fetchSoldItems, fetchVisibleProducts, tallySales } from '@/utils/storefront-data'
import HomePageClient from '@/components/HomePageClient'
import JsonLd from '@/components/JsonLd'
import type { Metadata } from 'next'
import { getPublicSettings, getStoreSettings } from '@/utils/settings'
import { organizationJsonLd, truncateText, websiteJsonLd } from '@/utils/seo'

// Cached and served from the CDN; refreshed hourly and immediately
// whenever products, settings or stock change (see utils/revalidate.ts)
export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings()
  // Shown as the Google result for the store name, so lead with what the store sells
  const title =
    settings.seo_home_title?.trim() ||
    `${settings.store_name} - Aquarium Plants, Aquascaping & Fish Supplies in Bangladesh`
  const description = truncateText(
    settings.seo_home_description?.trim() ||
      `Buy live aquarium plants, moss, aquasoil, hardscape, CO2, lighting, filters and fish care online in Bangladesh. ${settings.store_name} delivers nationwide with cash on delivery.`,
    160
  )
  const shareImage = settings.hero_image_url || settings.logo_url
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: '/' },
    // openGraph/twitter replace the layout defaults as a whole, so repeat the shared fields
    openGraph: {
      type: 'website',
      url: '/',
      siteName: settings.store_name,
      locale: 'en_BD',
      title,
      description,
      ...(shareImage ? { images: [{ url: shareImage, alt: settings.store_name }] } : {})
    },
    twitter: { card: 'summary_large_image', title, description, ...(shareImage ? { images: [shareImage] } : {}) }
  }
}

export default async function HomePage() {
  const supabase = createAdminClient()
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [{ data: categories }, products, allTimeItems] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    // Every visible product, newest first (paged past 1,000)
    fetchVisibleProducts(supabase),
    // Non-cancelled order items for Best Seller & Trending calculations (paged past 1,000)
    fetchSoldItems(supabase)
  ])

  const allTimeSales = tallySales(allTimeItems)
  const last30DaysSales = tallySales(allTimeItems, thirtyDaysAgo)

  const settings = await getPublicSettings()

  return (
    <>
    <JsonLd data={[organizationJsonLd(settings), websiteJsonLd(settings)]} />
    <HomePageClient
      products={toListingProducts(products)}
      categories={categories || []}
      allTimeSales={allTimeSales}
      last30DaysSales={last30DaysSales}
    />
    </>
  )
}
