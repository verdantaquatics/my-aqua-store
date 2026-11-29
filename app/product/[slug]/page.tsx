import { cache } from 'react'
import type { Metadata } from 'next'
import { createAdminClient } from '@/utils/supabase/server'
import { PUBLIC_PRODUCT_COLUMNS, toListingProducts } from '@/utils/product-columns'
import { sanitizeRichText } from '@/utils/sanitize'
import { notFound, permanentRedirect } from 'next/navigation'
import { getPublicSettings } from '@/utils/settings'
import {
  breadcrumbJsonLd,
  categoryTrail,
  formatTaka,
  productImages,
  productJsonLd,
  productMetaDescription
} from '@/utils/seo'
import { isProductAvailable } from '@/utils/variations'
import { categoryHref } from '@/utils/categories'
import JsonLd from '@/components/JsonLd'
import ProductDetailClient from '@/components/ProductDetailClient'

interface PageProps {
  params: Promise<{ slug: string }>
}

// Each product page is generated on its first visit, then served from the CDN.
// Refreshed hourly and immediately when products or stock change.
export const revalidate = 3600

export async function generateStaticParams() {
  return []
}

// Shared by generateMetadata and the page, so the product is fetched once per request
const getProduct = cache(async (slug: string) => {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('products')
    .select(`${PUBLIC_PRODUCT_COLUMNS}, categories(name, slug)`)
    .eq('slug', slug)
    .maybeSingle()
  return data
})

const getCategories = cache(async () => {
  const supabase = createAdminClient()
  const { data } = await supabase.from('categories').select('id, name, slug, parent_id').order('name')
  return data || []
})

/** A product renamed in the dashboard keeps its old URL working with a permanent redirect */
async function findRenamedProductSlug(slug: string): Promise<string | null> {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('products')
    .select('slug')
    .contains('previous_slugs', [slug])
    .eq('is_hidden', false)
    .limit(1)
    .maybeSingle()
  return error ? null : data?.slug || null
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const [product, settings] = await Promise.all([getProduct(slug), getPublicSettings()])
  if (!product || product.is_hidden) {
    // Also resolved here, before the page body renders. Note: while a loading.tsx boundary wraps
    // this route the response has already started streaming, so the redirect / 404 is delivered
    // in-page (meta refresh / noindex) rather than as a 308 / 404 status code.
    const renamed = await findRenamedProductSlug(slug)
    if (renamed && renamed !== slug) permanentRedirect(`/product/${renamed}`)
    notFound()
  }

  const title = `${product.name} - Buy Online in Bangladesh | ${formatTaka(product.price)}`
  const description = productMetaDescription(product, settings.store_name)
  const images = productImages(product.images).slice(0, 4)
  const canonical = `/product/${product.slug}`

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      url: canonical,
      title: `${product.name} | ${formatTaka(product.price)}`,
      description,
      siteName: settings.store_name,
      locale: 'en_BD',
      ...(images.length ? { images: images.map((url) => ({ url, alt: product.name })) } : {})
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | ${formatTaka(product.price)}`,
      description,
      ...(images.length ? { images: [images[0]] } : {})
    },
    other: {
      'product:price:amount': String(Number(product.price)),
      'product:price:currency': 'BDT',
      'product:availability': isProductAvailable(product) ? 'in stock' : 'out of stock'
    }
  }
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = createAdminClient()

  const product = await getProduct(slug)

  if (!product || product.is_hidden) {
    const renamed = await findRenamedProductSlug(slug)
    if (renamed && renamed !== slug) permanentRedirect(`/product/${renamed}`)
    notFound()
  }

  // Related products and settings in parallel
  const [categories, settings, { data: sameCategoryProducts }, { data: otherProducts }] = await Promise.all([
    getCategories(),
    getPublicSettings(),
    product.category_id
      ? supabase
          .from('products')
          .select(PUBLIC_PRODUCT_COLUMNS)
          .eq('category_id', product.category_id)
          .neq('id', product.id)
          .eq('is_hidden', false)
          .limit(4)
      : Promise.resolve({ data: [] as any[] }),
    supabase
      .from('products')
      .select(PUBLIC_PRODUCT_COLUMNS)
      .neq('id', product.id)
      .eq('is_hidden', false)
      .limit(8)
  ])

  // Same-category products first, topped up with others to 4
  const relatedProducts: any[] = []
  const seen = new Set<string>()
  for (const p of [...(sameCategoryProducts || []), ...(otherProducts || [])]) {
    if (relatedProducts.length >= 4) break
    if (!seen.has(p.id)) {
      seen.add(p.id)
      relatedProducts.push(p)
    }
  }

  const trail = categoryTrail(product.category_id, categories)
  const breadcrumbs = breadcrumbJsonLd([
    { name: 'Home', path: '/' },
    ...trail.map((c) => ({ name: c.name, path: categoryHref(c, settings) })),
    { name: product.name, path: `/product/${product.slug}` }
  ])

  return (
    <>
      <JsonLd data={[productJsonLd(product, settings), breadcrumbs]} />
      <ProductDetailClient
        product={{ ...product, description: sanitizeRichText(product.description) } as any}
        categories={categories}
        relatedProducts={toListingProducts(relatedProducts)}
      />
    </>
  )
}
