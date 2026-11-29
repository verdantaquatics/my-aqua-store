import { absoluteUrl, getSiteUrl } from '@/utils/site'
import { photosOnly } from '@/utils/media'
import { htmlToPlainText } from '@/utils/product-columns'
import { getPriceRange, isProductAvailable } from '@/utils/variations'
import { getAncestorIds } from '@/utils/categories'
import { getDeliveryCharge, isFlatDelivery } from '@/utils/delivery'
import type { Metadata } from 'next'
import type { PublicStoreSettings } from '@/utils/settings'

/**
 * Admins paste the verification code in many shapes: the bare code, the full
 * <meta> tag, or "google-site-verification=CODE" (DNS TXT style). Search engines
 * need just the code in the meta tag's content attribute.
 */
export function extractVerificationToken(input?: string | null): string {
  let value = String(input || '').trim()
  if (!value) return ''
  const content = value.match(/content\s*=\s*["']([^"']+)["']/i)
  if (content) value = content[1].trim()
  value = value.replace(/^(google-site-verification|facebook-domain-verification)\s*[=:]\s*/i, '')
  return value.replace(/[^A-Za-z0-9_\-]/g, '')
}

/** Product photos only (videos can't be used as share or search images) */
export function productImages(images?: string[] | null): string[] {
  return photosOnly(images)
}

/** Cut text at a word boundary to fit a meta description */
export function truncateText(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–-]+$/, '')}…`
}

export function formatTaka(amount: number | string): string {
  return `৳${Number(amount || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

interface SeoProduct {
  id: string
  name: string
  slug: string
  short_description?: string | null
  description?: string | null
  price: number | string
  old_price?: number | string | null
  stock?: number | null
  images?: string[] | null
  variations?: any
  category_id?: string | null
}

interface SeoCategory {
  id: string
  name: string
  slug: string
  parent_id?: string | null
}

export function productMetaDescription(product: SeoProduct, storeName: string): string {
  const own = (product.short_description || '').trim() || htmlToPlainText(product.description || '')
  const price = formatTaka(product.price)
  if (own.length >= 70) return truncateText(own)
  const lead = own ? `${own.replace(/[.\s]+$/, '')}. ` : ''
  return truncateText(
    `${lead}Buy ${product.name} online in Bangladesh at ${storeName} for ${price}. Nationwide home delivery, cash on delivery available.`
  )
}

/** Breadcrumb trail (root category first) for a category id */
export function categoryTrail(categoryId: string | null | undefined, categories: SeoCategory[]): SeoCategory[] {
  if (!categoryId) return []
  const self = categories.find((c) => c.id === categoryId)
  if (!self) return []
  const ancestors = getAncestorIds(categoryId, categories as any)
    .map((id) => categories.find((c) => c.id === id))
    .filter(Boolean) as SeoCategory[]
  return [...ancestors.reverse(), self]
}

// ---------------------------------------------------------------- JSON-LD

function sameAsLinks(settings: PublicStoreSettings): string[] {
  return [
    settings.social_facebook,
    settings.social_instagram,
    settings.social_youtube,
    settings.social_tiktok,
    settings.social_twitter,
    settings.social_linkedin
  ].filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u)))
}

function postalAddress(settings: PublicStoreSettings) {
  return {
    '@type': 'PostalAddress',
    ...(settings.contact_address?.trim() ? { streetAddress: settings.contact_address.trim() } : {}),
    ...(settings.store_city_name ? { addressLocality: settings.store_city_name } : {}),
    addressCountry: 'BD'
  }
}

export function organizationJsonLd(settings: PublicStoreSettings) {
  const site = getSiteUrl()
  const phone = settings.contact_phone || settings.contact_whatsapp
  return {
    '@context': 'https://schema.org',
    '@type': 'OnlineStore',
    '@id': `${site}/#organization`,
    name: settings.store_name,
    url: `${site}/`,
    ...(settings.logo_url ? { logo: absoluteUrl(settings.logo_url) } : {}),
    ...(settings.store_tagline ? { slogan: settings.store_tagline } : {}),
    ...(settings.contact_email ? { email: settings.contact_email } : {}),
    ...(phone ? { telephone: phone } : {}),
    address: postalAddress(settings),
    areaServed: { '@type': 'Country', name: 'Bangladesh' },
    currenciesAccepted: 'BDT',
    ...(phone || settings.contact_email
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            areaServed: 'BD',
            availableLanguage: ['en', 'bn'],
            ...(phone ? { telephone: phone } : {}),
            ...(settings.contact_email ? { email: settings.contact_email } : {})
          }
        }
      : {}),
    ...(sameAsLinks(settings).length ? { sameAs: sameAsLinks(settings) } : {})
  }
}

export function websiteJsonLd(settings: PublicStoreSettings) {
  const site = getSiteUrl()
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${site}/#website`,
    name: settings.store_name,
    url: `${site}/`,
    inLanguage: 'en-BD',
    publisher: { '@id': `${site}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${site}/products?q={search_term_string}` },
      'query-input': 'required name=search_term_string'
    }
  }
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path)
    }))
  }
}

// Only facts the store's settings state (delivery rate, Bangladesh-wide). Delivery
// times and return windows are left out so the markup never claims more than the policy.
function shippingDetails(settings: PublicStoreSettings) {
  const rates = isFlatDelivery(settings)
    ? [getDeliveryCharge(settings, true)]
    : [getDeliveryCharge(settings, true), getDeliveryCharge(settings, false)]
  return {
    '@type': 'OfferShippingDetails',
    shippingRate: { '@type': 'MonetaryAmount', value: Math.max(...rates), currency: 'BDT' },
    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'BD' }
  }
}

export function productJsonLd(product: SeoProduct, settings: PublicStoreSettings) {
  const site = getSiteUrl()
  const url = absoluteUrl(`/product/${product.slug}`)
  const images = productImages(product.images).map(absoluteUrl)
  const { low, high } = getPriceRange(product)
  const availability = isProductAvailable(product)
    ? 'https://schema.org/InStock'
    : 'https://schema.org/OutOfStock'
  const description = truncateText(
    htmlToPlainText(product.description || '') || product.short_description || product.name,
    5000
  )

  const offerCommon = {
    priceCurrency: 'BDT',
    availability,
    itemCondition: 'https://schema.org/NewCondition',
    url,
    seller: { '@id': `${site}/#organization` },
    shippingDetails: shippingDetails(settings)
  }

  const offers =
    low !== high
      ? { '@type': 'AggregateOffer', lowPrice: low, highPrice: high, offerCount: 1, ...offerCommon }
      : { '@type': 'Offer', price: low, ...offerCommon }

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    url,
    sku: product.id,
    ...(images.length ? { image: images } : {}),
    description,
    offers
  }
}

/**
 * Metadata for a simple public page: title, description, canonical and matching
 * share previews. (openGraph/twitter replace the layout defaults as a whole, so
 * the shared fields are repeated here.)
 */
export function buildPageMetadata(opts: {
  title: string
  description: string
  path: string
  storeName: string
  image?: string | null
}): Metadata {
  const shareTitle = `${opts.title} | ${opts.storeName}`
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: opts.path },
    openGraph: {
      type: 'website',
      url: opts.path,
      siteName: opts.storeName,
      locale: 'en_BD',
      title: shareTitle,
      description: opts.description,
      ...(opts.image ? { images: [{ url: opts.image, alt: opts.storeName }] } : {})
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description: opts.description,
      ...(opts.image ? { images: [opts.image] } : {})
    }
  }
}
