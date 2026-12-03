import { createAdminClient } from '@/utils/supabase/server'
import { toListingProducts } from '@/utils/product-columns'
import { fetchSoldItems, fetchVisibleProducts, tallySales } from '@/utils/storefront-data'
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
    title: 'Best Sellers - Most Popular Aquarium Products',
    description: `The all-time best selling aquarium plants, aquascaping essentials and equipment at ${settings.store_name}. Trusted by hobbyists all over Bangladesh.`,
    path: '/best-seller',
    storeName: settings.store_name,
    image: settings.hero_image_url || settings.logo_url
  })
}

export default async function BestSellerCollectionPage() {
  const settings = await getPublicSettings()
  if (!settings.show_best_seller) {
    notFound()
  }

  const supabase = createAdminClient()
  const autoBestSeller = settings.auto_best_seller !== false

  const [{ data: categories }, allProducts, allTimeItems] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    fetchVisibleProducts(supabase),
    // All-time sales calculation from non-cancelled orders (paged past 1,000 items)
    autoBestSeller ? fetchSoldItems(supabase) : Promise.resolve([])
  ])

  let bestSellerProducts = allProducts

  if (autoBestSeller) {
    const salesMap = tallySales(allTimeItems)

    bestSellerProducts = [...bestSellerProducts]
      .filter((p) => (salesMap[p.id] || 0) > 0 || Boolean(p.is_best_seller))
      .sort((a, b) => (salesMap[b.id] || 0) - (salesMap[a.id] || 0))
  } else {
    bestSellerProducts = bestSellerProducts.filter((p) => p.is_best_seller)
  }

  return (
    <CollectionPageClient
      title="All-Time Best Sellers"
      titleBn="সর্বোচ্চ বিক্রিত পণ্য"
      subtitle="Our most loved, highest-rated, and frequently ordered aquascaping essentials."
      subtitleBn="ক্রেতাদের সবচেয়ে প্রিয় ও সবচেয়ে বেশি অর্ডার করা অ্যাকোয়াস্কেপিং পণ্যসমূহ।"
      badgeText="Customer Favorites"
      badgeTextBn="ক্রেতাদের পছন্দ"
      badgeColorClass="bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/30"
      products={toListingProducts(bestSellerProducts)}
      categories={categories || []}
    />
  )
}
