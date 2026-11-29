import { cache } from 'react'
import type { Metadata } from 'next'
import { createAdminClient } from '@/utils/supabase/server'
import { PUBLIC_PRODUCT_COLUMNS, toListingProducts, htmlToPlainText } from '@/utils/product-columns'
import { getDescendantIds, FEATURED_CATEGORY_ID, categoryHref } from '@/utils/categories'
import { notFound, permanentRedirect } from 'next/navigation'
import { getPublicSettings } from '@/utils/settings'
import { breadcrumbJsonLd, categoryTrail, truncateText } from '@/utils/seo'
import { absoluteUrl } from '@/utils/site'
import { firstPhoto } from '@/utils/media'
import JsonLd from '@/components/JsonLd'
import CategoryPageClient from '@/components/CategoryPageClient'

interface PageProps {
  params: Promise<{ slug: string }>
}

// Generated on first visit, then served from the CDN (refreshed on changes)
export const revalidate = 3600

export async function generateStaticParams() {
  return []
}

function productCategoryIds(product: any): string[] {
  const ids: string[] = Array.isArray(product.variations?.category_ids)
    ? [...product.variations.category_ids]
    : product.category_id ? [product.category_id] : []
  if (product.is_featured && !ids.includes(FEATURED_CATEGORY_ID)) ids.push(FEATURED_CATEGORY_ID)
  return ids
}

// Shared by generateMetadata and the page (one set of queries per request)
const getCategoryData = cache(async (slug: string) => {
  const supabase = createAdminClient()
  const [{ data: allCategories }, { data: products }] = await Promise.all([
    supabase.from('categories').select('*').order('name'),
    supabase
      .from('products')
      .select(`${PUBLIC_PRODUCT_COLUMNS}, categories(name, slug)`)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
  ])

  const categories = allCategories || []
  const category = categories.find((c: any) => c.slug === slug)
  if (!category) return null

  // Only products in this category or any category below it
  const treeIds = new Set([category.id, ...getDescendantIds(category.id, categories)])
  const inCategory = (products || []).filter((p) => productCategoryIds(p).some((id) => treeIds.has(id)))
  return { category, categories, products: inCategory }
})

/** Old category URLs (before a rename in the dashboard) redirect permanently to the new one */
async function findRenamedCategorySlug(slug: string): Promise<string | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('categories')
    .select('slug')
    .contains('previous_slugs', [slug])
    .limit(1)
    .maybeSingle()
  return error ? null : data?.slug || null
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const [data, settings] = await Promise.all([getCategoryData(slug), getPublicSettings()])
  if (!data) {
    // Also resolved here, before the page body renders. Note: while a loading.tsx boundary wraps
    // this route the response has already started streaming, so the redirect / 404 is delivered
    // in-page (meta refresh / noindex) rather than as a 308 / 404 status code.
    const renamed = await findRenamedCategorySlug(slug)
    if (renamed && renamed !== slug) permanentRedirect(`/category/${renamed}`)
    notFound()
  }
  const { category, products } = data

  const title = `${category.name} - Buy Online in Bangladesh`
  const own = htmlToPlainText(category.description || '')
  const description = truncateText(
    own.length >= 70
      ? own
      : `${own ? `${own.replace(/[.\s]+$/, '')}. ` : ''}Shop ${products.length} ${category.name.toLowerCase()} products online at ${settings.store_name}. Best prices in Bangladesh with nationwide home delivery.`
  )
  const canonical = `/category/${category.slug}`
  const image = products.map((p: any) => firstPhoto(p.images)).find(Boolean)

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      url: canonical,
      title: `${category.name} | ${settings.store_name}`,
      description,
      siteName: settings.store_name,
      locale: 'en_BD',
      ...(image ? { images: [{ url: image, alt: category.name }] } : {})
    },
    twitter: { card: 'summary_large_image', title: `${category.name} | ${settings.store_name}`, description }
  }
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params
  const data = await getCategoryData(slug)

  if (!data) {
    const renamed = await findRenamedCategorySlug(slug)
    if (renamed && renamed !== slug) permanentRedirect(`/category/${renamed}`)
    notFound()
  }

  const { category, categories, products } = data

  // /category/featured duplicates /featured: send visitors and search engines to one URL
  const settings = await getPublicSettings()
  if (category.id === FEATURED_CATEGORY_ID && settings.show_featured) {
    permanentRedirect('/featured')
  }

  const trail = categoryTrail(category.id, categories)

  const structuredData = [
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      ...trail.map((c) => ({ name: c.name, path: categoryHref(c, settings) }))
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: category.name,
      url: absoluteUrl(`/category/${category.slug}`),
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: products.length,
        itemListElement: products.slice(0, 30).map((p: any, index: number) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: absoluteUrl(`/product/${p.slug}`),
          name: p.name
        }))
      }
    }
  ]

  return (
    <>
      <JsonLd data={structuredData} />
      <CategoryPageClient
        category={category}
        allCategories={categories}
        initialProducts={toListingProducts(products) as any}
      />
    </>
  )
}
