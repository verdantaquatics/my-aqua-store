import type { MetadataRoute } from 'next'
import { createAdminClient } from '@/utils/supabase/server'
import { getPublicSettings } from '@/utils/settings'
import { absoluteUrl } from '@/utils/site'
import { POLICIES } from '@/utils/policies'
import { FEATURED_CATEGORY_ID } from '@/utils/categories'

// Rebuilt hourly, and right away when products, categories or settings change
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getPublicSettings()
  const supabase = createAdminClient()

  const [productsRes, categoriesRes] = await Promise.all([
    supabase.from('products').select('slug, updated_at, created_at').eq('is_hidden', false),
    supabase.from('categories').select('id, slug, created_at')
  ])

  // updated_at only exists after the v9 migration; fall back to the basic columns
  let products: Array<{ slug: string; updated_at?: string | null; created_at?: string | null }> = productsRes.data || []
  if (productsRes.error) {
    const { data } = await supabase.from('products').select('slug, created_at').eq('is_hidden', false)
    products = data || []
  }
  const categories = (categoriesRes.data || []).filter((c) => c.slug && c.id !== FEATURED_CATEGORY_ID)

  const latestProductChange = products.reduce<string | undefined>((latest, p) => {
    const t = p.updated_at || p.created_at || undefined
    return t && (!latest || t > latest) ? t : latest
  }, undefined)

  const page = (
    path: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    lastModified?: string
  ): MetadataRoute.Sitemap[number] => ({
    url: absoluteUrl(path),
    priority,
    changeFrequency,
    ...(lastModified ? { lastModified: new Date(lastModified) } : {})
  })

  const entries: MetadataRoute.Sitemap = [
    page('/', 1, 'daily', latestProductChange),
    page('/products', 0.9, 'daily', latestProductChange)
  ]

  if (settings.show_featured) entries.push(page('/featured', 0.7, 'weekly'))
  if (settings.show_trending) entries.push(page('/trending', 0.6, 'weekly'))
  if (settings.show_best_seller) entries.push(page('/best-seller', 0.6, 'weekly'))

  for (const c of categories) {
    entries.push(page(`/category/${c.slug}`, 0.8, 'weekly'))
  }

  for (const p of products) {
    if (!p.slug) continue
    entries.push(page(`/product/${p.slug}`, 0.8, 'weekly', p.updated_at || p.created_at || undefined))
  }

  // Same rule the footer uses to decide whether the About page has anything to show
  if (settings.about_enabled && (settings.about_story || settings.contact_address || settings.contact_phone || settings.contact_whatsapp || settings.contact_email)) {
    entries.push(page('/about', 0.4, 'monthly'))
  }
  entries.push(page('/contact', 0.4, 'monthly'))
  entries.push(page('/track', 0.2, 'yearly'))
  for (const policy of POLICIES) {
    entries.push(page(policy.path, 0.3, 'yearly'))
  }

  return entries
}
