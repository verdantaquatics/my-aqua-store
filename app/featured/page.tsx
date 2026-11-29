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
    title: 'Featured Products - Hand-Picked Aquarium Plants & Gear',
    description: `Hand-picked aquarium plants, aquascaping supplies and equipment recommended by ${settings.store_name}. Order online with delivery all over Bangladesh.`,
    path: '/featured',
    storeName: settings.store_name,
    image: settings.hero_image_url || settings.logo_url
  })
}

export default async function FeaturedCollectionPage() {
  const settings = await getPublicSettings()
  if (!settings.show_featured) {
    notFound()
  }

  const supabase = createAdminClient()

  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    supabase
      .from('products')
      .select(PUBLIC_PRODUCT_COLUMNS)
      .eq('is_featured', true)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
  ])

  return (
    <CollectionPageClient
      title="Featured Products"
      titleBn="ফিচার্ড পণ্য"
      subtitle="Carefully curated and hand-picked showcase items recommended by our store."
      subtitleBn="আমাদের স্টোরের বাছাই করা ও সুপারিশকৃত বিশেষ পণ্যসমূহ।"
      badgeText="Curated Showcase"
      badgeTextBn="বাছাইকৃত সংগ্রহ"
      badgeColorClass="bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30"
      products={toListingProducts(products)}
      categories={categories || []}
    />
  )
}
