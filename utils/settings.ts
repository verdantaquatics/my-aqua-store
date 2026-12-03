import { createAdminClient } from '@/utils/supabase/server'
import { normalizeStorefrontTheme, type StorefrontThemeId } from '@/utils/storefront-themes'
import { DEFAULT_LOW_STOCK_THRESHOLD, normalizeLowStockThreshold } from '@/utils/stock-levels'

export { DEFAULT_LOW_STOCK_THRESHOLD, normalizeLowStockThreshold }

export interface StoreSettings {
  id?: string
  // Branding
  store_name: string
  store_tagline: string
  logo_url: string
  favicon_url: string
  watermark_enabled: boolean
  // Hero Section
  hero_image_url: string
  hero_badge_text: string
  hero_title: string
  hero_subtitle: string
  hero_description: string
  // Where the hero "Shop Now" button links to (site path, #anchor or http(s) URL)
  hero_button_link: string
  // Theme
  theme_color: string
  // Storefront look (fonts, greys, corners, home page layout); see utils/storefront-themes.ts
  storefront_theme: StorefrontThemeId
  // Payment Options & Methods
  cod_enabled: boolean
  cod_prepay_delivery: boolean
  bkash_enabled: boolean
  // bKash Personal (Send Money)
  bkash_personal_enabled: boolean
  bkash_personal_number: string
  bkash_personal_name: string
  bkash_personal_qr_url: string
  // Email Integration (Resend)
  resend_api_key: string
  resend_from_email: string
  email_invoice_enabled: boolean
  email_dispatched_enabled: boolean
  email_cancelled_enabled: boolean
  daily_digest_enabled: boolean
  daily_digest_time: string
  daily_digest_email: string
  // Stock level that counts as "low" in Analytics, the Products filter and the daily digest
  low_stock_threshold: number
  // bKash Credentials
  bkash_api_url: string
  bkash_app_key: string
  bkash_app_secret: string
  bkash_username: string
  bkash_password: string
  // Courier Providers (Both can be active, one, or neither)
  pathao_enabled: boolean
  steadfast_enabled: boolean
  active_shipping_provider: 'pathao' | 'steadfast'
  pathao_api_url: string
  pathao_client_id: string
  pathao_client_secret: string
  pathao_username: string
  pathao_password: string
  pathao_store_id: string
  steadfast_api_key: string
  steadfast_secret_key: string
  steadfast_base_url: string
  // Flexible Shipping & Delivery Charges
  store_city_name: string
  store_city_id: number
  shipping_zone_1_label: string
  shipping_zone_2_label: string
  delivery_charge_inside_dhaka: number
  delivery_charge_outside_dhaka: number
  // 'zone' = inside/outside store city rates, 'flat' = one rate nationwide
  delivery_mode: 'zone' | 'flat'
  delivery_charge_flat: number
  // About & Contact Details
  about_enabled: boolean
  about_story: string
  contact_phone: string
  contact_whatsapp: string
  contact_email: string
  contact_address: string
  google_map_embed_url: string
  // Social Media Channels
  social_facebook: string
  social_instagram: string
  social_youtube: string
  social_tiktok: string
  social_twitter: string
  social_linkedin: string
  // Marketing & Tracking Pixels
  meta_pixel_id: string
  meta_conversions_api_token: string
  meta_test_event_code: string
  meta_domain_verification: string
  google_analytics_id: string
  google_tag_manager_id: string
  google_site_verification: string
  tiktok_pixel_id: string
  tiktok_events_api_token: string
  custom_head_scripts: string
  // Invoice Print Styling
  invoice_print_colorful: boolean
  // Hero Overlay Opacity (0-100)
  hero_overlay_opacity: number
  // Featured / Trending / Best Seller slider overlay opacity (0-100)
  showcase_overlay_opacity: number
  // Show the "All Products" grid at the bottom of the home page
  show_all_products: boolean
  // Block right-click / long-press saving and dragging of storefront images
  protect_images: boolean
  // Custom Watermark Image
  watermark_image_url: string
  // About Page Value Pillars
  about_quality_title: string
  about_quality_desc: string
  about_delivery_title: string
  about_delivery_desc: string
  about_support_title: string
  about_support_desc: string
  // Special Collections
  show_featured: boolean
  show_best_seller: boolean
  show_trending: boolean
  auto_best_seller: boolean
  auto_trending: boolean
  // Bangla versions of the home hero texts (empty = show the English text)
  hero_badge_text_bn: string
  hero_title_bn: string
  hero_subtitle_bn: string
  hero_description_bn: string
  // Admin-editable checkout payment labels (empty = built-in default)
  checkout_labels: CheckoutLabels
  // Google search result title / description for the home page (empty = built-in default)
  seo_home_title: string
  seo_home_description: string
  // Policy pages (rich text HTML). Empty = the built-in draft from utils/policies.ts
  policy_refund: string
  policy_terms: string
  policy_privacy: string
  policy_shipping: string
  updated_at?: string
}

export const CHECKOUT_LABEL_KEYS = [
  'cod_title',
  'cod_desc',
  'bkash_personal_title',
  'bkash_personal_desc',
  'bkash_title',
  'bkash_desc',
  'secure_badge'
] as const

export type CheckoutLabelKey = typeof CHECKOUT_LABEL_KEYS[number]
/** e.g. { cod_title_en: '...', cod_title_bn: '...' } */
export type CheckoutLabels = Partial<Record<`${CheckoutLabelKey}_${'en' | 'bn'}`, string>>

/** Keep only known label keys with short plain-text values */
export function normalizeCheckoutLabels(input: unknown): CheckoutLabels {
  const out: CheckoutLabels = {}
  if (!input || typeof input !== 'object') return out
  for (const key of CHECKOUT_LABEL_KEYS) {
    for (const lang of ['en', 'bn'] as const) {
      const field = `${key}_${lang}` as const
      const value = (input as Record<string, unknown>)[field]
      if (typeof value === 'string' && value.trim()) {
        out[field] = value.replace(/[<>]/g, '').trim().slice(0, 300)
      }
    }
  }
  return out
}

export interface PublicStoreSettings {
  store_name: string
  store_tagline: string
  logo_url: string
  favicon_url: string
  watermark_enabled: boolean
  hero_image_url: string
  hero_badge_text: string
  hero_title: string
  hero_subtitle: string
  hero_description: string
  // Where the hero "Shop Now" button links to (site path, #anchor or http(s) URL)
  hero_button_link: string
  theme_color: string
  storefront_theme: StorefrontThemeId
  cod_enabled: boolean
  cod_prepay_delivery: boolean
  bkash_enabled: boolean
  bkash_personal_enabled: boolean
  bkash_personal_number: string
  bkash_personal_name: string
  bkash_personal_qr_url: string
  pathao_enabled: boolean
  steadfast_enabled: boolean
  active_shipping_provider: 'pathao' | 'steadfast'
  store_city_name: string
  store_city_id: number
  shipping_zone_1_label: string
  shipping_zone_2_label: string
  delivery_charge_inside_dhaka: number
  delivery_charge_outside_dhaka: number
  about_enabled: boolean
  about_story: string
  contact_phone: string
  contact_whatsapp: string
  contact_email: string
  contact_address: string
  google_map_embed_url: string
  social_facebook: string
  social_instagram: string
  social_youtube: string
  social_tiktok: string
  social_twitter: string
  social_linkedin: string
  meta_pixel_id: string
  meta_domain_verification: string
  google_analytics_id: string
  google_tag_manager_id: string
  google_site_verification: string
  tiktok_pixel_id: string
  custom_head_scripts: string
  invoice_print_colorful: boolean
  hero_overlay_opacity: number
  showcase_overlay_opacity: number
  show_all_products: boolean
  protect_images: boolean
  delivery_mode: 'zone' | 'flat'
  delivery_charge_flat: number
  watermark_image_url: string
  about_quality_title: string
  about_quality_desc: string
  about_delivery_title: string
  about_delivery_desc: string
  about_support_title: string
  about_support_desc: string
  show_featured: boolean
  show_best_seller: boolean
  show_trending: boolean
  auto_best_seller: boolean
  auto_trending: boolean
  hero_badge_text_bn: string
  hero_title_bn: string
  hero_subtitle_bn: string
  hero_description_bn: string
  checkout_labels: CheckoutLabels
}

export const DEFAULT_SETTINGS: StoreSettings = {
  store_name: 'Verdant Aquatics',
  store_tagline: 'Premium Aquariums, Accessories & Aquatic Plants in Bangladesh',
  logo_url: '/logo.jpeg',
  favicon_url: '/logo.jpeg',
  watermark_enabled: false,
  hero_image_url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=1600',
  hero_badge_text: 'Premium Aquascaping Shop',
  hero_title: 'Create Your Own',
  hero_subtitle: 'Underwater Paradise',
  hero_description: 'Explore our curated selection of high-clarity rimless aquariums, smart filtration systems, full-spectrum lights, and natural plants. Get delivery all over Bangladesh and pay securely with bKash.',
  theme_color: 'emerald',
  storefront_theme: 'classic',
  cod_enabled: true,
  cod_prepay_delivery: true,
  bkash_enabled: true,
  bkash_personal_enabled: false,
  bkash_personal_number: '',
  bkash_personal_name: '',
  bkash_personal_qr_url: '',
  resend_api_key: process.env.RESEND_API_KEY || '',
  resend_from_email: process.env.RESEND_FROM_EMAIL || '',
  email_invoice_enabled: true,
  email_dispatched_enabled: true,
  email_cancelled_enabled: true,
  daily_digest_enabled: false,
  daily_digest_time: '20:00',
  daily_digest_email: '',
  low_stock_threshold: DEFAULT_LOW_STOCK_THRESHOLD,
  bkash_api_url: process.env.BKASH_API_URL || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta',
  bkash_app_key: process.env.BKASH_APP_KEY || '',
  bkash_app_secret: process.env.BKASH_APP_SECRET || '',
  bkash_username: process.env.BKASH_USERNAME || '',
  bkash_password: process.env.BKASH_PASSWORD || '',
  pathao_enabled: true,
  steadfast_enabled: true,
  active_shipping_provider: 'pathao',
  pathao_api_url: process.env.PATHAO_API_URL || 'https://courier-api-sandbox.pathao.com',
  pathao_client_id: process.env.PATHAO_CLIENT_ID || '',
  pathao_client_secret: process.env.PATHAO_CLIENT_SECRET || '',
  pathao_username: process.env.PATHAO_USERNAME || '',
  pathao_password: process.env.PATHAO_PASSWORD || '',
  pathao_store_id: process.env.PATHAO_STORE_ID || '',
  steadfast_api_key: process.env.STEADFAST_API_KEY || '',
  steadfast_secret_key: process.env.STEADFAST_SECRET_KEY || '',
  steadfast_base_url: process.env.STEADFAST_BASE_URL || 'https://portal.steadfast.com.bd/api/v1',
  store_city_name: 'Khulna',
  store_city_id: 1,
  shipping_zone_1_label: 'Inside Khulna',
  shipping_zone_2_label: 'Outside Khulna',
  delivery_charge_inside_dhaka: 80,
  delivery_charge_outside_dhaka: 130,
  delivery_mode: 'zone',
  delivery_charge_flat: 100,
  about_enabled: true,
  about_story: '',
  contact_phone: '',
  contact_whatsapp: '',
  contact_email: '',
  contact_address: '',
  google_map_embed_url: '',
  social_facebook: '',
  social_instagram: '',
  social_youtube: '',
  social_tiktok: '',
  social_twitter: '',
  social_linkedin: '',
  meta_pixel_id: '',
  meta_conversions_api_token: '',
  meta_test_event_code: '',
  meta_domain_verification: '',
  google_analytics_id: '',
  google_tag_manager_id: '',
  google_site_verification: '',
  tiktok_pixel_id: '',
  tiktok_events_api_token: '',
  custom_head_scripts: '',
  invoice_print_colorful: false,
  hero_overlay_opacity: 35,
  hero_button_link: '/products',
  showcase_overlay_opacity: 60,
  show_all_products: false,
  protect_images: true,
  watermark_image_url: '',
  about_quality_title: '',
  about_quality_desc: '',
  about_delivery_title: '',
  about_delivery_desc: '',
  about_support_title: '',
  about_support_desc: '',
  show_featured: true,
  show_best_seller: true,
  show_trending: true,
  auto_best_seller: true,
  auto_trending: true,
  hero_badge_text_bn: '',
  hero_title_bn: '',
  hero_subtitle_bn: '',
  hero_description_bn: '',
  checkout_labels: {},
  seo_home_title: '',
  seo_home_description: '',
  policy_refund: '',
  policy_terms: '',
  policy_privacy: '',
  policy_shipping: ''
}

// In-memory caching for server requests (TTL: 30 seconds)
let cachedSettings: StoreSettings | null = null
let cacheTimestamp = 0
const CACHE_TTL_MS = 30 * 1000

export async function getStoreSettings(forceFresh = false): Promise<StoreSettings> {
  const now = Date.now()
  if (!forceFresh && cachedSettings && (now - cacheTimestamp < CACHE_TTL_MS)) {
    return cachedSettings
  }

  try {
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .limit(1)
      .single()

    if (error || !data) {
      return cachedSettings || DEFAULT_SETTINGS
    }

    const resolved: StoreSettings = {
      ...DEFAULT_SETTINGS,
      ...data,
      watermark_enabled: data.watermark_enabled !== undefined ? Boolean(data.watermark_enabled) : DEFAULT_SETTINGS.watermark_enabled,
      // Columns added by supabase_migrate_v10 (absent before it runs: defaults apply)
      storefront_theme: normalizeStorefrontTheme(data.storefront_theme),
      low_stock_threshold: normalizeLowStockThreshold(data.low_stock_threshold),
      cod_enabled: data.cod_enabled !== undefined ? Boolean(data.cod_enabled) : DEFAULT_SETTINGS.cod_enabled,
      cod_prepay_delivery: data.cod_prepay_delivery !== undefined ? Boolean(data.cod_prepay_delivery) : DEFAULT_SETTINGS.cod_prepay_delivery,
      bkash_enabled: data.bkash_enabled !== undefined ? Boolean(data.bkash_enabled) : DEFAULT_SETTINGS.bkash_enabled,
      bkash_personal_enabled: data.bkash_personal_enabled !== undefined ? Boolean(data.bkash_personal_enabled) : DEFAULT_SETTINGS.bkash_personal_enabled,
      bkash_personal_number: data.bkash_personal_number || '',
      bkash_personal_name: data.bkash_personal_name || '',
      bkash_personal_qr_url: data.bkash_personal_qr_url || '',
      resend_api_key: data.resend_api_key || DEFAULT_SETTINGS.resend_api_key,
      resend_from_email: data.resend_from_email || DEFAULT_SETTINGS.resend_from_email,
      email_invoice_enabled: data.email_invoice_enabled !== undefined ? Boolean(data.email_invoice_enabled) : DEFAULT_SETTINGS.email_invoice_enabled,
      email_dispatched_enabled: data.email_dispatched_enabled !== undefined ? Boolean(data.email_dispatched_enabled) : DEFAULT_SETTINGS.email_dispatched_enabled,
      email_cancelled_enabled: data.email_cancelled_enabled !== undefined ? Boolean(data.email_cancelled_enabled) : DEFAULT_SETTINGS.email_cancelled_enabled,
      daily_digest_enabled: data.daily_digest_enabled !== undefined ? Boolean(data.daily_digest_enabled) : DEFAULT_SETTINGS.daily_digest_enabled,
      daily_digest_time: data.daily_digest_time || DEFAULT_SETTINGS.daily_digest_time,
      daily_digest_email: data.daily_digest_email || DEFAULT_SETTINGS.daily_digest_email,
      pathao_enabled: data.pathao_enabled !== undefined ? Boolean(data.pathao_enabled) : DEFAULT_SETTINGS.pathao_enabled,
      steadfast_enabled: data.steadfast_enabled !== undefined ? Boolean(data.steadfast_enabled) : DEFAULT_SETTINGS.steadfast_enabled,
      store_city_name: data.store_city_name || DEFAULT_SETTINGS.store_city_name,
      store_city_id: Number(data.store_city_id ?? DEFAULT_SETTINGS.store_city_id),
      shipping_zone_1_label: data.shipping_zone_1_label || DEFAULT_SETTINGS.shipping_zone_1_label,
      shipping_zone_2_label: data.shipping_zone_2_label || DEFAULT_SETTINGS.shipping_zone_2_label,
      delivery_charge_inside_dhaka: Number(data.delivery_charge_inside_dhaka ?? DEFAULT_SETTINGS.delivery_charge_inside_dhaka),
      delivery_charge_outside_dhaka: Number(data.delivery_charge_outside_dhaka ?? DEFAULT_SETTINGS.delivery_charge_outside_dhaka),
      delivery_mode: data.delivery_mode === 'flat' ? 'flat' : 'zone',
      delivery_charge_flat: Number(data.delivery_charge_flat ?? DEFAULT_SETTINGS.delivery_charge_flat),
      about_enabled: data.about_enabled !== undefined ? Boolean(data.about_enabled) : DEFAULT_SETTINGS.about_enabled,
      about_story: data.about_story ?? '',
      contact_phone: data.contact_phone ?? '',
      contact_whatsapp: data.contact_whatsapp ?? '',
      contact_email: data.contact_email ?? '',
      contact_address: data.contact_address ?? '',
      google_map_embed_url: data.google_map_embed_url ?? '',
      social_facebook: data.social_facebook ?? '',
      social_instagram: data.social_instagram ?? '',
      social_youtube: data.social_youtube ?? '',
      social_tiktok: data.social_tiktok ?? '',
      social_twitter: data.social_twitter ?? '',
      social_linkedin: data.social_linkedin ?? '',
      meta_pixel_id: data.meta_pixel_id ?? '',
      meta_conversions_api_token: data.meta_conversions_api_token ?? '',
      meta_test_event_code: data.meta_test_event_code ?? '',
      meta_domain_verification: data.meta_domain_verification ?? '',
      google_analytics_id: data.google_analytics_id ?? '',
      google_tag_manager_id: data.google_tag_manager_id ?? '',
      google_site_verification: data.google_site_verification ?? '',
      tiktok_pixel_id: data.tiktok_pixel_id ?? '',
      tiktok_events_api_token: data.tiktok_events_api_token ?? '',
      custom_head_scripts: data.custom_head_scripts ?? '',
      invoice_print_colorful: data.invoice_print_colorful !== undefined ? Boolean(data.invoice_print_colorful) : DEFAULT_SETTINGS.invoice_print_colorful,
      hero_overlay_opacity: data.hero_overlay_opacity != null ? Number(data.hero_overlay_opacity) : DEFAULT_SETTINGS.hero_overlay_opacity,
      hero_button_link: data.hero_button_link || DEFAULT_SETTINGS.hero_button_link,
      showcase_overlay_opacity: data.showcase_overlay_opacity != null ? Number(data.showcase_overlay_opacity) : DEFAULT_SETTINGS.showcase_overlay_opacity,
      show_all_products: data.show_all_products != null ? Boolean(data.show_all_products) : DEFAULT_SETTINGS.show_all_products,
      protect_images: data.protect_images != null ? Boolean(data.protect_images) : DEFAULT_SETTINGS.protect_images,
      watermark_image_url: data.watermark_image_url ?? '',
      about_quality_title: data.about_quality_title ?? '',
      about_quality_desc: data.about_quality_desc ?? '',
      about_delivery_title: data.about_delivery_title ?? '',
      about_delivery_desc: data.about_delivery_desc ?? '',
      about_support_title: data.about_support_title ?? '',
      about_support_desc: data.about_support_desc ?? '',
      show_featured: data.show_featured !== undefined ? Boolean(data.show_featured) : DEFAULT_SETTINGS.show_featured,
      show_best_seller: data.show_best_seller !== undefined ? Boolean(data.show_best_seller) : DEFAULT_SETTINGS.show_best_seller,
      show_trending: data.show_trending !== undefined ? Boolean(data.show_trending) : DEFAULT_SETTINGS.show_trending,
      auto_best_seller: data.auto_best_seller !== undefined ? Boolean(data.auto_best_seller) : DEFAULT_SETTINGS.auto_best_seller,
      auto_trending: data.auto_trending !== undefined ? Boolean(data.auto_trending) : DEFAULT_SETTINGS.auto_trending,
      hero_badge_text_bn: data.hero_badge_text_bn ?? '',
      hero_title_bn: data.hero_title_bn ?? '',
      hero_subtitle_bn: data.hero_subtitle_bn ?? '',
      hero_description_bn: data.hero_description_bn ?? '',
      checkout_labels: normalizeCheckoutLabels(data.checkout_labels),
      seo_home_title: data.seo_home_title ?? '',
      seo_home_description: data.seo_home_description ?? '',
      policy_refund: data.policy_refund ?? '',
      policy_terms: data.policy_terms ?? '',
      policy_privacy: data.policy_privacy ?? '',
      policy_shipping: data.policy_shipping ?? ''
    }
    cachedSettings = resolved
    cacheTimestamp = now
    return resolved
  } catch (err) {
    console.error('Error fetching store_settings:', err)
    return cachedSettings || DEFAULT_SETTINGS
  }
}

export async function getPublicSettings(): Promise<PublicStoreSettings> {
  const full = await getStoreSettings()
  return {
    store_name: full.store_name,
    store_tagline: full.store_tagline,
    logo_url: full.logo_url || DEFAULT_SETTINGS.logo_url,
    favicon_url: full.favicon_url || full.logo_url || DEFAULT_SETTINGS.favicon_url,
    watermark_enabled: full.watermark_enabled,
    hero_image_url: full.hero_image_url || DEFAULT_SETTINGS.hero_image_url,
    hero_badge_text: full.hero_badge_text,
    hero_title: full.hero_title,
    hero_subtitle: full.hero_subtitle,
    hero_description: full.hero_description,
    hero_button_link: full.hero_button_link,
    theme_color: full.theme_color || 'emerald',
    storefront_theme: full.storefront_theme,
    cod_enabled: full.cod_enabled,
    cod_prepay_delivery: full.cod_prepay_delivery,
    bkash_enabled: full.bkash_enabled,
    bkash_personal_enabled: full.bkash_personal_enabled,
    bkash_personal_number: full.bkash_personal_number,
    bkash_personal_name: full.bkash_personal_name,
    bkash_personal_qr_url: full.bkash_personal_qr_url,
    pathao_enabled: full.pathao_enabled,
    steadfast_enabled: full.steadfast_enabled,
    active_shipping_provider: full.active_shipping_provider || 'pathao',
    store_city_name: full.store_city_name,
    store_city_id: full.store_city_id,
    shipping_zone_1_label: full.shipping_zone_1_label,
    shipping_zone_2_label: full.shipping_zone_2_label,
    delivery_charge_inside_dhaka: full.delivery_charge_inside_dhaka,
    delivery_charge_outside_dhaka: full.delivery_charge_outside_dhaka,
    delivery_mode: full.delivery_mode,
    delivery_charge_flat: full.delivery_charge_flat,
    about_enabled: full.about_enabled,
    about_story: full.about_story,
    contact_phone: full.contact_phone,
    contact_whatsapp: full.contact_whatsapp,
    contact_email: full.contact_email,
    contact_address: full.contact_address,
    google_map_embed_url: full.google_map_embed_url,
    social_facebook: full.social_facebook,
    social_instagram: full.social_instagram,
    social_youtube: full.social_youtube,
    social_tiktok: full.social_tiktok,
    social_twitter: full.social_twitter,
    social_linkedin: full.social_linkedin,
    meta_pixel_id: full.meta_pixel_id,
    meta_domain_verification: full.meta_domain_verification,
    google_analytics_id: full.google_analytics_id,
    google_tag_manager_id: full.google_tag_manager_id,
    google_site_verification: full.google_site_verification,
    tiktok_pixel_id: full.tiktok_pixel_id,
    custom_head_scripts: full.custom_head_scripts,
    invoice_print_colorful: full.invoice_print_colorful,
    hero_overlay_opacity: full.hero_overlay_opacity,
    showcase_overlay_opacity: full.showcase_overlay_opacity,
    show_all_products: full.show_all_products,
    protect_images: full.protect_images,
    watermark_image_url: full.watermark_image_url,
    about_quality_title: full.about_quality_title,
    about_quality_desc: full.about_quality_desc,
    about_delivery_title: full.about_delivery_title,
    about_delivery_desc: full.about_delivery_desc,
    about_support_title: full.about_support_title,
    about_support_desc: full.about_support_desc,
    show_featured: full.show_featured,
    show_best_seller: full.show_best_seller,
    show_trending: full.show_trending,
    auto_best_seller: full.auto_best_seller,
    auto_trending: full.auto_trending,
    hero_badge_text_bn: full.hero_badge_text_bn,
    hero_title_bn: full.hero_title_bn,
    hero_subtitle_bn: full.hero_subtitle_bn,
    hero_description_bn: full.hero_description_bn,
    checkout_labels: full.checkout_labels
  }
}

// Credentials that must never be sent to a browser in full
export const SECRET_SETTING_KEYS = [
  'bkash_app_key',
  'bkash_app_secret',
  'bkash_username',
  'bkash_password',
  'pathao_client_id',
  'pathao_client_secret',
  'pathao_username',
  'pathao_password',
  'steadfast_api_key',
  'steadfast_secret_key',
  'resend_api_key',
  'meta_conversions_api_token',
  'tiktok_events_api_token'
] as const

const SECRET_MASK_PREFIX = '••••••••'

export function isMaskedSecret(value: unknown): boolean {
  return typeof value === 'string' && value.startsWith(SECRET_MASK_PREFIX)
}

/** Replace secret values with a mask showing only the last 4 characters */
export function maskSecretSettings<T extends Record<string, any>>(settings: T): T {
  const masked: Record<string, any> = { ...settings }
  for (const key of SECRET_SETTING_KEYS) {
    const value = masked[key]
    if (typeof value === 'string' && value.length > 0) {
      masked[key] = SECRET_MASK_PREFIX + (value.length > 8 ? value.slice(-4) : '')
    }
  }
  return masked as T
}

export function invalidateSettingsCache() {
  cachedSettings = null
  cacheTimestamp = 0
}

export { formatExternalUrl } from '@/utils/url'
export { type ThemePalette, THEME_PALETTES } from '@/utils/theme'
