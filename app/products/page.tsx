import { createAdminClient } from '@/utils/supabase/server'
import { PUBLIC_PRODUCT_COLUMNS, toListingProducts } from '@/utils/product-columns'
import CollectionPageClient from '@/components/CollectionPageClient'
import type { Metadata } from 'next'
import { getPublicSettings } from '@/utils/settings'
import { buildPageMetadata } from '@/utils/seo'

// Full catalog ("View all products" from the home page). Cached on the CDN;
// refreshed hourly and whenever products or stock change.
export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings()
  return buildPageMetadata({
    title: 'All Products - Aquarium Plants, Equipment & Supplies',
    description: `Shop every product at ${settings.store_name}: live aquarium plants, moss, aquascaping hardscape, CO2, lighting, filters and fish care. Delivery all over Bangladesh.`,
    path: '/products',
    storeName: settings.store_name,
    image: settings.hero_image_url || settings.logo_url
  })
}

export default async function AllProductsPage() {
  const supabase = createAdminClient()

  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    supabase
      .from('products')
      .select(PUBLIC_PRODUCT_COLUMNS)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
  ])

  return (
    <CollectionPageClient
      title="All Products"
      titleBn="সকল পণ্য"
      subtitle="Browse our complete range of aquariums, plants, livestock and accessories."
      subtitleBn="অ্যাকোয়ারিয়াম, প্ল্যান্ট, লাইভস্টক ও এক্সেসরিজের সম্পূর্ণ সংগ্রহ দেখুন।"
      badgeText="Full Catalog"
      badgeTextBn="সম্পূর্ণ ক্যাটালগ"
      badgeColorClass="bg-brand-500/20 text-brand-300 ring-1 ring-brand-500/30"
      products={toListingProducts(products)}
      categories={categories || []}
    />
  )
}
