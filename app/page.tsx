import { createAdminClient } from '@/utils/supabase/server'
import { PUBLIC_PRODUCT_COLUMNS, toListingProducts } from '@/utils/product-columns'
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

  const [{ data: categories }, { data: products }, { data: allTimeItems }] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    supabase
      .from('products')
      .select(PUBLIC_PRODUCT_COLUMNS)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false }),
    // Non-cancelled order items for Best Seller & Trending calculations
    supabase
      .from('order_items')
      .select('product_id, quantity, orders!inner(created_at, order_status)')
      .neq('orders.order_status', 'Cancelled')
  ])

  const allTimeSales: Record<string, number> = {}
  const last30DaysSales: Record<string, number> = {}

  if (allTimeItems) {
    allTimeItems.forEach((item: any) => {
      const pid = item.product_id
      const qty = Number(item.quantity || 1)
      if (pid) {
        allTimeSales[pid] = (allTimeSales[pid] || 0) + qty
        if (item.orders?.created_at && new Date(item.orders.created_at) >= new Date(thirtyDaysAgo)) {
          last30DaysSales[pid] = (last30DaysSales[pid] || 0) + qty
        }
      }
    })
  }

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
