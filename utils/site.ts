/**
 * Public, canonical origin of the storefront (no trailing slash), used for
 * canonical URLs, the sitemap, Open Graph and structured data.
 * Set NEXT_PUBLIC_SITE_URL in production (e.g. https://verdantaquatic.com).
 */
export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://verdantaquatic.com'
  return raw.trim().replace(/\/+$/, '')
}

/** Absolute URL for a site path ("/product/x") or an already absolute URL */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`
  return `${getSiteUrl()}${path}`
}
