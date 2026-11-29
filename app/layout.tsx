import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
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
import NextTopLoader from 'nextjs-toploader'
import { getPublicSettings } from '@/utils/settings'
import { createAdminClient } from '@/utils/supabase/server'
import { getSiteUrl } from '@/utils/site'
import { extractVerificationToken, truncateText } from '@/utils/seo'

const inter = Inter({ subsets: ['latin'] })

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

  return (
    <html lang="en" suppressHydrationWarning>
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

