'use client'

import React, { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Search, Filter, X } from 'lucide-react'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import CartDrawer from '@/components/CartDrawer'
import ProductCard from '@/components/ProductCard'
import ShowcaseSection from '@/components/ShowcaseSection'
import { useStore, useStorefrontTheme } from '@/context/StoreContext'
import { useLanguage } from '@/context/LanguageContext'
import { getDescendantIds, FEATURED_CATEGORY_ID, categoryHref } from '@/utils/categories'
import { safeSiteLink } from '@/utils/url'
import { isProductAvailable } from '@/utils/variations'
import type { StorefrontThemeId } from '@/utils/storefront-themes'

// The other themes' home-page pieces load only when one of them is active
const ThemedHero = dynamic(() => import('@/components/themes/ThemedHero'))
const ThemedCatalogFrame = dynamic(() => import('@/components/themes/ThemedCatalogFrame'))

interface Product {
  id: string
  category_id: string
  name: string
  slug: string
  description: string
  price: number
  old_price: number
  stock: number
  images: string[]
  variations: any
  is_featured: boolean
  is_best_seller?: boolean
  is_trending?: boolean
  is_hidden?: boolean
}

interface Category {
  id: string
  parent_id?: string | null
  name: string
  slug: string
}

interface HomePageClientProps {
  products: Product[]
  categories: Category[]
  allTimeSales?: Record<string, number>
  last30DaysSales?: Record<string, number>
  initialSearch?: string
}

// Products shown on the home page before "View all" (two rows of 4 on desktop)
const HOME_PREVIEW_COUNT = 8

type OtherTheme = Exclude<StorefrontThemeId, 'classic'>

// Search bar section. Classic keeps its original classes; in Aquascape the next
// section's wave (or the sand's dune) is drawn over the bottom of this one.
const CLASSIC_SEARCH_SECTION = 'bg-white border-b border-slate-200/80 shadow-xs py-4 sm:py-6 transition-all'
const THEMED_SEARCH_SECTION: Record<OtherTheme, string> = {
  minimal: 'border-b border-slate-200 bg-white py-5 sm:py-8',
  editorial: 'border-b border-slate-200 bg-white py-5 sm:py-8',
  bento: 'border-b border-slate-200 bg-white py-5 sm:py-8',
  aquascape: 'border-b border-slate-200 bg-white pb-9 pt-5 sm:pb-12 sm:pt-8'
}

// "All Products" section. Classic keeps its original classes exactly.
interface CatalogStyles {
  main: string
  header: string
  /** Wraps the heading and the item count (Classic: no class) */
  titleRow?: string
  heading: string
  count: string
  pills: string
  pill: string
  pillOn: string
  pillOff: string
  grid: string
  moreButton: string
}

const CLASSIC_CATALOG: CatalogStyles = {
  main: 'flex-1 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 w-full',
  header: 'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 sm:pb-6 border-b border-slate-200',
  heading: 'text-xl sm:text-2xl font-black tracking-tight text-slate-950',
  count: 'mt-0.5 sm:mt-1 text-xs text-slate-500',
  pills: 'flex flex-wrap gap-1.5 sm:gap-2 py-4 sm:py-6 overflow-x-auto',
  pill: 'rounded-full px-3 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold tracking-wide transition-all border',
  pillOn: 'bg-brand-600 text-white border-transparent shadow-sm',
  pillOff: 'bg-white text-slate-700 border-slate-200 hover:border-slate-300',
  grid: 'grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6',
  moreButton: 'inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-brand-500 transition'
}

const THEMED_CATALOG_BASE = {
  header: 'flex items-end justify-between gap-2',
  titleRow: 'flex flex-wrap items-baseline gap-x-3 gap-y-1',
  pills: 'flex flex-wrap gap-2 overflow-x-auto pb-7 pt-5',
  pill: 'h-10 rounded-full border px-4 text-[13px] font-bold transition-colors',
  pillOn: 'border-brand-600 bg-brand-600 text-white',
  pillOff: 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
}

const THEMED_CATALOG: Record<OtherTheme, CatalogStyles> = {
  minimal: {
    ...THEMED_CATALOG_BASE,
    main: 'mx-auto w-full max-w-7xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-[88px] lg:px-8',
    heading: 'text-2xl font-semibold tracking-[-0.02em] text-slate-900 sm:text-[30px]',
    count: 'text-sm text-slate-500',
    grid: 'grid grid-cols-2 gap-x-3 gap-y-7 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10',
    moreButton: 'inline-flex h-12 items-center rounded-[6px] border border-slate-300 bg-white px-7 text-sm font-bold text-slate-900 transition-colors hover:border-slate-900'
  },
  editorial: {
    ...THEMED_CATALOG_BASE,
    main: 'mx-auto w-full max-w-7xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-[88px] lg:px-8',
    heading: 'text-2xl font-semibold tracking-[-0.01em] text-slate-900 sm:text-[30px]',
    count: 'text-sm text-slate-500',
    grid: 'grid grid-cols-2 gap-x-3.5 gap-y-10 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-14',
    moreButton: 'inline-flex h-12 items-center border border-slate-300 bg-white px-7 text-sm font-bold text-slate-900 transition-colors hover:border-slate-900'
  },
  bento: {
    ...THEMED_CATALOG_BASE,
    main: 'mx-auto w-full max-w-7xl px-3 pb-14 pt-12 sm:px-6 sm:py-20 lg:px-8',
    heading: 'text-2xl font-bold tracking-[-0.02em] text-slate-900 sm:text-[30px]',
    count: 'text-sm text-slate-600',
    grid: 'grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4',
    moreButton: 'inline-flex h-12 items-center rounded-[16px] border border-slate-300 bg-white px-7 text-sm font-bold text-slate-900 transition-colors hover:border-slate-900'
  },
  aquascape: {
    ...THEMED_CATALOG_BASE,
    main: 'mx-auto w-full max-w-7xl px-3 pb-16 pt-[76px] sm:px-6 sm:pb-[104px] sm:pt-[100px] lg:px-8',
    heading: 'text-2xl font-extrabold text-slate-900 sm:text-[30px]',
    count: 'text-sm text-slate-500',
    grid: 'grid grid-cols-2 gap-x-3 gap-y-[18px] lg:grid-cols-4 lg:gap-x-6 lg:gap-y-8',
    moreButton: 'inline-flex h-12 items-center rounded-[20px] border border-slate-300 bg-white px-7 text-sm font-bold text-slate-900 transition-colors hover:border-slate-900'
  }
}

// Applies ?search= (used by the navbar's mobile search) without making the
// whole home page dynamic, so the page itself can stay cached on the CDN
function SearchParamSync({ current, onSearch }: { current: string; onSearch: (query: string) => void }) {
  const searchParams = useSearchParams()
  const search = searchParams.get('search') || ''

  useEffect(() => {
    // Ignore the address-bar updates made while typing in the search box below
    if (!search || search === current) return
    onSearch(search)
    setTimeout(() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }, [search])

  return null
}

export default function HomePageClient({ products, categories, allTimeSales = {}, last30DaysSales = {}, initialSearch = '' }: HomePageClientProps) {
  const router = useRouter()
  const { settings } = useStore()
  const { t, toBengaliDigits, isBangla } = useLanguage()
  const theme = useStorefrontTheme()
  const isClassic = theme === 'classic'
  const catalogStyles = theme === 'classic' ? CLASSIC_CATALOG : THEMED_CATALOG[theme]
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch)
  const [cartDrawerOpen, setCartDrawerOpen] = useState<boolean>(false)

  // Visible products
  const visibleProducts = products.filter((p) => !p.is_hidden)

  // 1. Featured Collection (Manual)
  const featuredProducts = visibleProducts.filter((p) => p.is_featured)

  // 2. Trending Collection (Auto vs Manual)
  const trendingProducts = [...visibleProducts]
    .filter((p) => {
      if (settings.auto_trending === false) {
        return Boolean(p.is_trending)
      }
      return (last30DaysSales[p.id] || 0) > 0 || Boolean(p.is_trending)
    })
    .sort((a, b) => {
      if (settings.auto_trending !== false) {
        const salesA = last30DaysSales[a.id] || 0
        const salesB = last30DaysSales[b.id] || 0
        if (salesB !== salesA) return salesB - salesA
      }
      return 0
    })

  // 3. Best Seller Collection (Auto vs Manual)
  const bestSellerProducts = [...visibleProducts]
    .filter((p) => {
      if (settings.auto_best_seller === false) {
        return Boolean(p.is_best_seller)
      }
      return (allTimeSales[p.id] || 0) > 0 || Boolean(p.is_best_seller)
    })
    .sort((a, b) => {
      if (settings.auto_best_seller !== false) {
        const salesA = allTimeSales[a.id] || 0
        const salesB = allTimeSales[b.id] || 0
        if (salesB !== salesA) return salesB - salesA
      }
      return 0
    })

  // Filter products for the main catalog by search, visibility, and category
  const filteredProducts = visibleProducts.filter((product) => {
    // 1. Search Query Match
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          product.description?.toLowerCase().includes(searchQuery.toLowerCase())

    if (!matchesSearch) return false

    // 2. Category Match (including child categories)
    if (selectedCategoryId === 'all') return true

    // Find all children of the selected category
    const matchingCategoryIds = [selectedCategoryId, ...getDescendantIds(selectedCategoryId, categories)]

    const productCatIds: string[] = Array.isArray(product.variations?.category_ids)
      ? [...product.variations.category_ids]
      : product.category_id ? [product.category_id] : []

    if (product.is_featured && !productCatIds.includes(FEATURED_CATEGORY_ID)) {
      productCatIds.push(FEATURED_CATEGORY_ID)
    }

    return matchingCategoryIds.some((id) => productCatIds.includes(id))
  })

  // Top level categories for the pill bar
  const parentCategories = categories.filter((c) => !c.parent_id)

  // The products section is always on the home page (the collection sliders are optional,
  // so without it the page could be empty). It previews two rows with a "View all" link,
  // unless "show full catalog" is enabled in Settings. Searches always show every match.
  const isSearching = searchQuery.trim().length > 0
  const isPreview = !settings.show_all_products && !isSearching
  const shownProducts = isPreview ? filteredProducts.slice(0, HOME_PREVIEW_COUNT) : filteredProducts
  const selectedCategory = categories.find((c) => c.id === selectedCategoryId)
  const viewAllHref = selectedCategory ? categoryHref(selectedCategory, settings) : '/products'
  const shopNowHref = safeSiteLink(settings.hero_button_link) || '/products'

  // Keep the search in the address bar (?search=) so results can be shared, bookmarked and restored
  useEffect(() => {
    const timer = setTimeout(() => {
      const query = searchQuery.trim()
      const url = query ? `/?search=${encodeURIComponent(query)}` : '/'
      if (window.location.pathname === '/' && `${window.location.pathname}${window.location.search}` !== url) {
        window.history.replaceState(window.history.state, '', url)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Hero texts: the Bangla versions from Settings when the site is in Bangla (English if not filled in)
  const heroBadge = (isBangla && settings.hero_badge_text_bn) || settings.hero_badge_text
  const heroTitle = (isBangla && settings.hero_title_bn) || settings.hero_title
  const heroSubtitle = (isBangla && settings.hero_subtitle_bn) || settings.hero_subtitle
  const heroDescription = (isBangla && settings.hero_description_bn) || settings.hero_description

  // Scales the left-side gradient with the overlay setting (35% = original look, 0% = none)
  const heroOverlay = (settings.hero_overlay_opacity ?? 35) / 100
  const heroGradientStrength = Math.min(1, heroOverlay / 0.35)

  // Collection sections are hidden while searching
  const showFeatured = !searchQuery && settings.show_featured && featuredProducts.length > 0
  const showTrending = !searchQuery && settings.show_trending && trendingProducts.length > 0
  const showBestSellers = !searchQuery && settings.show_best_seller && bestSellerProducts.length > 0

  // Bento: two product tiles beside the hero (featured first, in stock first)
  const tilePool = theme === 'bento' ? [...featuredProducts, ...visibleProducts.filter((p) => !p.is_featured)] : []
  const heroTileProducts = [...tilePool.filter((p) => isProductAvailable(p)), ...tilePool.filter((p) => !isProductAvailable(p))].slice(0, 2)

  const renderProductCard = (product: Product) => (
    <ProductCard
      key={product.id}
      product={product}
      categories={categories}
      onAddToCartSuccess={() => setCartDrawerOpen(true)}
    />
  )

  // Featured, Trending and Best Sellers (each hidden when empty or switched off)
  const showcaseSections = (
    <>
      {/* SHOWCASE SECTION 1: FEATURED */}
      {showFeatured && (
        <ShowcaseSection
          title={isBangla ? 'ফিচার্ড কালেকশন' : 'Featured Collection'}
          subtitle={isBangla ? 'সেরা বাছাইকৃত পণ্য' : 'Hand-Picked Selections'}
          badgeText={isBangla ? 'সেরা বাছাইকৃত' : 'Hand-Picked Selections'}
          type="featured"
          viewAllHref="/featured"
          products={featuredProducts}
          categories={categories}
          bgStyle="bg-white"
        />
      )}

      {/* SHOWCASE SECTION 2: TRENDING */}
      {showTrending && (
        <ShowcaseSection
          title={isBangla ? 'এই মাসের ট্রেন্ডিং' : 'Trending This Month'}
          subtitle={isBangla ? 'জনপ্রিয় পণ্যসমূহ' : 'Hot Right Now'}
          badgeText={isBangla ? 'জনপ্রিয় ট্রেন্ড' : 'Hot Right Now'}
          type="trending"
          viewAllHref="/trending"
          products={trendingProducts}
          categories={categories}
          bgStyle="bg-slate-50/70"
        />
      )}

      {/* SHOWCASE SECTION 3: BEST SELLERS */}
      {showBestSellers && (
        <ShowcaseSection
          title={isBangla ? 'সর্বকালের সেরা বিক্রিত' : 'All-Time Best Sellers'}
          subtitle={isBangla ? 'গ্রাহকদের পছন্দের পণ্য' : 'Customer Favorites'}
          badgeText={isBangla ? 'গ্রাহকদের পছন্দ' : 'Customer Favorites'}
          type="best_seller"
          viewAllHref="/best-seller"
          products={bestSellerProducts}
          categories={categories}
          bgStyle="bg-white"
        />
      )}
    </>
  )

  // "All Products": every theme keeps the same search, category filter and grid
  const catalogSection = (
    <main id="catalog" className={catalogStyles.main}>
      
      {/* Catalog Header */}
      <div className={catalogStyles.header}>
        <div className={catalogStyles.titleRow}>
          <h2 className={catalogStyles.heading}>
            {searchQuery ? (isBangla ? `"${searchQuery}" এর সার্চ ফলাফল` : `Search Results for "${searchQuery}"`) : t('nav.all_products')}
          </h2>
          <p className={catalogStyles.count}>
            {isBangla
              ? `${toBengaliDigits(filteredProducts.length)} টি পণ্য`
              : `${filteredProducts.length} items`}
          </p>
        </div>
        {isClassic && isPreview && filteredProducts.length > HOME_PREVIEW_COUNT && (
          <Link
            href={viewAllHref}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-800"
          >
            {isBangla ? 'সব দেখুন' : 'View all'} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className={catalogStyles.pills}>
        <button
          onClick={() => setSelectedCategoryId('all')}
          aria-pressed={isClassic ? undefined : selectedCategoryId === 'all'}
          className={`${catalogStyles.pill} ${selectedCategoryId === 'all' ? catalogStyles.pillOn : catalogStyles.pillOff}`}
        >
          {t('nav.all_products')}
        </button>
        {parentCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => setSelectedCategoryId(category.id)}
            aria-pressed={isClassic ? undefined : selectedCategoryId === category.id}
            className={`${catalogStyles.pill} ${selectedCategoryId === category.id ? catalogStyles.pillOn : catalogStyles.pillOff}`}
          >
            {category.name}
          </button>
        ))}
      </div>

      {/* PRODUCTS GRID (2 columns on mobile, 4 on desktop) */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-16 sm:py-20 bg-white rounded-xl border border-dashed border-slate-300">
          <Filter className="h-8 w-8 sm:h-10 sm:w-10 text-slate-400 mx-auto mb-3" />
          <p className="text-sm sm:text-base font-bold text-slate-900">{isBangla ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}</p>
          <p className="mt-1 text-xs text-slate-500">{isBangla ? 'অনুগ্রহ করে অন্য ক্যাটাগরি বা অনুসন্ধানী শব্দ দিয়ে চেষ্টা করুন।' : 'Try matching a different category or search term.'}</p>
        </div>
      ) : (
        <div className={catalogStyles.grid}>
          {shownProducts.map(renderProductCard)}
        </div>
      )}

      {isPreview && filteredProducts.length > HOME_PREVIEW_COUNT && (
        <div className="flex justify-center pt-8">
          <Link
            href={viewAllHref}
            className={catalogStyles.moreButton}
          >
            {isBangla
              ? `সব পণ্য দেখুন (${toBengaliDigits(filteredProducts.length)})`
              : `View all products (${filteredProducts.length})`}
            {isClassic && <ArrowRight className="h-4 w-4" />}
          </Link>
        </div>
      )}
    </main>
  )

  return (
    <div className="flex flex-col min-h-screen">
      <Suspense fallback={null}>
        <SearchParamSync current={searchQuery} onSearch={setSearchQuery} />
      </Suspense>
      <Navbar onCartToggle={() => setCartDrawerOpen(true)} />
      
      {/* DYNAMIC HERO SECTION */}
      {isClassic ? (
        <section className="relative overflow-hidden bg-slate-950 text-white py-24 sm:py-32">
          {settings.hero_image_url && (
            // Largest element on the page: preloaded so it appears first
            <Image
              src={settings.hero_image_url}
              alt=""
              fill
              priority
              fetchPriority="high"
              sizes="100vw"
              className="z-0 object-cover object-center"
            />
          )}
          <div 
            className="absolute inset-0 z-[1]"
            style={{ backgroundColor: `rgba(2, 6, 23, ${heroOverlay})` }}
          />
          <div
            className="absolute inset-0 z-[1]"
            style={{
              background: `linear-gradient(to right, rgba(2, 6, 23, ${0.8 * heroGradientStrength}), rgba(2, 6, 23, ${0.4 * heroGradientStrength}), transparent)`
            }}
          />
        
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              {heroBadge && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/10 px-3.5 py-1 text-xs font-bold text-brand-400 ring-1 ring-inset ring-brand-500/20 mb-6 uppercase tracking-wider">
                  {heroBadge}
                </span>
              )}
              <h1 className="text-4xl font-black tracking-tight sm:text-6xl text-white leading-tight">
                {heroTitle}{' '}
                {heroSubtitle && (
                  <span className="text-brand-400">{heroSubtitle}</span>
                )}
              </h1>
              <p className="mt-6 text-base sm:text-lg leading-relaxed text-slate-300">
                {heroDescription}
              </p>
              <div className="mt-8 flex items-center gap-x-4">
                <Link
                  href={shopNowHref}
                  className="rounded-lg bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-lg hover:bg-brand-500 transition-all"
                >
                  {t('hero.shop_now')}
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <ThemedHero
          theme={theme}
          badge={heroBadge}
          title={heroTitle}
          subtitle={heroSubtitle}
          description={heroDescription}
          shopNowHref={shopNowHref}
          parentCategories={parentCategories}
          categories={categories}
          tileProducts={heroTileProducts}
          onAddToCartSuccess={() => setCartDrawerOpen(true)}
        />
      )}

      {/* TOP SEARCH BAR SECTION (Right below hero banner, above featured) */}
      <section className={isClassic ? CLASSIC_SEARCH_SECTION : THEMED_SEARCH_SECTION[theme]}>
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="relative flex items-center">
            <Search className="absolute left-4 h-4 w-4 sm:h-5 sm:w-5 text-brand-600/70 pointer-events-none" />
            <input
              type="text"
              id="top-product-search"
              placeholder={isBangla ? 'পণ্য বা কালেকশন খুঁজুন (যেমন: ব্যাগ, ওয়ালেট...)' : 'Search products by name or keywords...'}
              aria-label={isBangla ? 'পণ্য খুঁজুন' : 'Search products'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border-2 border-brand-500/50 hover:border-brand-500/80 bg-slate-50/80 hover:bg-white focus:bg-white py-3 sm:py-3.5 pl-11 sm:pl-12 pr-10 text-xs sm:text-sm font-medium text-slate-900 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/15 shadow-sm transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 p-1 rounded-full text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition"
                title="Clear search"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* SHOWCASE SECTIONS (Bento draws its grey canvas around them) */}
      {theme === 'bento' ? (
        (showFeatured || showTrending || showBestSellers) && (
          <div className="bg-[#efeff1] px-3 pb-12 pt-9 sm:px-6 sm:pb-[72px] sm:pt-14 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-10 sm:gap-14">{showcaseSections}</div>
          </div>
        )
      ) : (
        showcaseSections
      )}

      {/* ALL PRODUCTS MAIN CATALOG SECTION */}
      {isClassic ? catalogSection : <ThemedCatalogFrame theme={theme}>{catalogSection}</ThemedCatalogFrame>}

      {/* DYNAMIC FOOTER */}
      <Footer />

      {/* Cart Slide-out Drawer */}
      <CartDrawer isOpen={cartDrawerOpen} onClose={() => setCartDrawerOpen(false)} />
    </div>
  )
}
