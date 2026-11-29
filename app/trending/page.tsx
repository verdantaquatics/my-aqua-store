import { createAdminClient } from '@/utils/supabase/server'
import { PUBLIC_PRODUCT_COLUMNS, toListingProducts } from '@/utils/product-columns'
import { getPublicSettings } from '@/utils/settings'
import { notFound } from 'next/navigation'
import CollectionPageClient from '@/components/CollectionPageClient'
import type { Metadata } from 'next'
import { buildPageMetadata } from '@/utils/seo'

// Cached and served from the CDN; refreshed hourly and on changes
export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings()
  return buildPageMetadata({
    title: 'Trending Aquarium Products',
    description: `The aquarium plants and aquascaping products Bangladeshi hobbyists are buying most at ${settings.store_name} right now. Order online with nationwide delivery.`,
    path: '/trending',
    storeName: settings.store_name,
    image: settings.hero_image_url || settings.logo_url
  })
}

export default async function TrendingCollectionPage() {
  const settings = await getPublicSettings()
  if (!settings.show_trending) {
    notFound()
  }

  const supabase = createAdminClient()
  const autoTrending = settings.auto_trending !== false
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [{ data: categories }, { data: allProducts }, { data: recentItems }] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    supabase.from('products').select(PUBLIC_PRODUCT_COLUMNS).eq('is_hidden', false),
    // 30-day sales calculation
    autoTrending
      ? supabase
          .from('order_items')
          .select('product_id, quantity, orders!inner(created_at, order_status)')
          .gte('orders.created_at', thirtyDaysAgo)
          .neq('orders.order_status', 'Cancelled')
      : Promise.resolve({ data: [] as any[] })
  ])

  let trendingProducts = allProducts || []

  if (autoTrending) {
    const salesMap: Record<string, number> = {}
    ;(recentItems || []).forEach((item: any) => {
      const pid = item.product_id
      if (pid) {
        salesMap[pid] = (salesMap[pid] || 0) + Number(item.quantity || 1)
      }
    })

    trendingProducts = [...trendingProducts]
      .filter((p) => (salesMap[p.id] || 0) > 0 || Boolean(p.is_trending))
      .sort((a, b) => (salesMap[b.id] || 0) - (salesMap[a.id] || 0))
  } else {
    trendingProducts = trendingProducts.filter((p) => p.is_trending)
  }

  return (
    <CollectionPageClient
      title="Trending Products"
      titleBn="জনপ্রিয় পণ্য"
      subtitle="The hottest products generating the most interest and sales over the past 30 days."
      subtitleBn="গত ৩০ দিনে সবচেয়ে বেশি আগ্রহ ও বিক্রি হওয়া পণ্যসমূহ।"
      badgeText="Hot Right Now"
      badgeTextBn="এখন জনপ্রিয়"
      badgeColorClass="bg-purple-500/20 text-purple-300 ring-1 ring-purple-500/30"
      products={toListingProducts(trendingProducts)}
      categories={categories || []}
    />
  )
}
