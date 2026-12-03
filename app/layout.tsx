import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { Inter, Fraunces, Space_Grotesk, Baloo_Da_2 } from 'next/font/google'
import '@/app/globals.css'
import { CartProvider } from '@/context/CartContext'
import { StoreProvider } from '@/context/StoreContext'
import { LanguageProvider } from '@/context/LanguageContext'
import { CustomerProvider } from '@/context/CustomerContext'
import ThemeProvider from '@/components/ThemeProvider'
import TrackingScripts from '@/components/TrackingScripts'
import PromoRibbon from '@/components/PromoRibbon'
import { LazyAuthModal, LazyPromoBanner } from '@/components/DeferredOverlays'
import FloatingActionButtons from '@/components/FloatingActionButtons'
import ImageProtection from '@/components/ImageProtection'
import ThemePreview from '@/components/ThemePreview'
import NextTopLoader from 'nextjs-toploader'
import { getPublicSettings } from '@/utils/settings'
import { THEME_PALETTES } from '@/utils/theme'
import { normalizeStorefrontTheme } from '@/utils/storefront-themes'
import { createAdminClient } from '@/utils/supabase/server'
import { getSiteUrl } from '@/utils/site'
import { extractVerificationToken, truncateText } from '@/utils/seo'

const inter = Inter({ subsets: ['latin'] })

// Heading fonts of the storefront themes. Not preloaded: the browser only downloads
// the one the active theme uses (Classic and Minimal download none of them).
const fraunces = Fraunces({
  subsets: ['latin'],
  axes: ['opsz'],
  style: ['normal', 'italic'],
  variable: '--font-fraunces',
  preload: false,
  display: 'swap'
})
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk', preload: false, display: 'swap' })
const baloo = Baloo_Da_2({ subsets: ['bengali', 'latin'], variable: '--font-baloo', preload: false, display: 'swap' })

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings()
  // A favicon uploaded in Settings wins; otherwise the icons generated from public/logo.jpeg
  const customIcon = settings.favicon_url && settings.favicon_url !== '/logo.jpeg' ? settings.favicon_url : null
  const defaultTitle = `${settings.store_name} - ${settings.store_tagline || 'Online Store'}`
  const description = truncateText(
    settings.hero_description || 'Your one-stop online shop in Bangladesh.'
  )
  const shareImage = settings.hero_image_url || settings.logo_url

  const metadata: Metadata = {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: defaultTitle,
      // Pages set their own title; the store name is appended automatically
      template: `%s | ${settings.store_name}`
    },
    description,
    applicationName: settings.store_name,
    openGraph: {
      type: 'website',
      siteName: settings.store_name,
      locale: 'en_BD',
      title: defaultTitle,
      description,
      ...(shareImage ? { images: [{ url: shareImage, alt: settings.store_name }] } : {})
    },
    twitter: {
      card: 'summary_large_image',
      title: defaultTitle,
      description,
      ...(shareImage ? { images: [shareImage] } : {})
    },
    icons: {
      icon: customIcon
        ? [{ url: customIcon }, { url: '/favicon.ico', sizes: 'any' }]
        : [{ url: '/favicon.ico', sizes: 'any' }, { url: '/icon-192.png', type: 'image/png', sizes: '192x192' }],
      shortcut: '/favicon.ico',
      // iOS needs a PNG; WebP uploads are not supported there
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }]
    }
  }

  const verification: NonNullable<Metadata['verification']> = {}
  const googleToken = extractVerificationToken(settings.google_site_verification)
  if (googleToken) {
    verification.google = googleToken
  }
  const facebookToken = extractVerificationToken(settings.meta_domain_verification)
  if (facebookToken) {
    verification.other = {
      'facebook-domain-verification': facebookToken
    }
  }

  if (Object.keys(verification).length > 0) {
    metadata.verification = verification
  }

  return metadata
}

/** Origin of the image storage, so the browser can open the connection early */
function storageOrigin(): string | null {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : null
  } catch {
    return null
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const settings = await getPublicSettings()
  const supabase = createAdminClient()

  // Fetch categories & active promotions in parallel
  const [categoriesRes, promotionsRes] = await Promise.all([
    supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true }),
    supabase
      .from('promotions')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
  ])

  const categories = categoriesRes.data || []
  const promotions = promotionsRes.data || []

  const activeRibbon = promotions.find((p) => p.type === 'ribbon') || null
  const activeBanner = promotions.find((p) => p.type === 'banner') || null

  // Theme and colour palette are written into the HTML, so the first paint is already right
  const storefrontTheme = normalizeStorefrontTheme(settings.storefront_theme)
  const palette = THEME_PALETTES[settings.theme_color] || THEME_PALETTES.emerald
  const paletteStyle = Object.fromEntries(
    Object.entries(palette.colors).map(([shade, rgb]) => [`--color-primary-${shade}`, rgb])
  ) as CSSProperties

  return (
    <html
      lang="en"
      data-theme={storefrontTheme}
      className={`${fraunces.variable} ${spaceGrotesk.variable} ${baloo.variable}`}
      style={paletteStyle}
      suppressHydrationWarning
    >
      <head>
        {storageOrigin() && <link rel="preconnect" href={storageOrigin()!} crossOrigin="" />}
        {storageOrigin() && <link rel="dns-prefetch" href={storageOrigin()!} />}
      </head>
      <body suppressHydrationWarning className={`${inter.className} bg-slate-50 text-slate-900 antialiased min-h-screen flex flex-col`}>
        {/* Thin progress bar shown as soon as a link is clicked */}
        <NextTopLoader color="rgb(var(--color-primary-500, 16 185 129))" height={3} showSpinner={false} shadow={false} />
        <TrackingScripts settings={settings} />
        <LanguageProvider>
          <ThemeProvider themeColor={settings.theme_color}>
            <StoreProvider initialSettings={settings} initialCategories={categories}>
              <CustomerProvider>
                <CartProvider>
                  <div className="print:hidden">
                    <PromoRibbon ribbon={activeRibbon} />
                    <LazyPromoBanner banner={activeBanner} />
                  </div>
                  <LazyAuthModal />
                  <FloatingActionButtons />
                  <ImageProtection />
                  <ThemePreview />
                  {children}
                </CartProvider>
              </CustomerProvider>
            </StoreProvider>
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}

