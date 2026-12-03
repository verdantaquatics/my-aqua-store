'use client'

// Home-page hero for the Minimal, Editorial, Bento and Aquascape themes. Uses the
// same hero settings as Classic (photo, texts and their Bangla versions, overlay
// strength, button link). Bento adds product, category and trust tiles; Aquascape
// puts the photo in a planted tank with the top-level categories as pebbles.

import React, { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Droplet, Smartphone, Truck } from 'lucide-react'
import ProductCard, { type Product, type Category } from '@/components/ProductCard'
import { useStore } from '@/context/StoreContext'
import { useLanguage } from '@/context/LanguageContext'
import { categoryHref } from '@/utils/categories'
import { describeDeliveryCharges } from '@/utils/delivery'
import type { ThemedCardTheme } from '@/components/themes/ThemedProductCard'

interface ThemedHeroProps {
  theme: ThemedCardTheme
  badge?: string
  title?: string
  subtitle?: string
  description?: string
  shopNowHref: string
  /** Top-level categories: Bento's category tile and Aquascape's pebbles */
  parentCategories: Category[]
  /** Every category, for the category names on the Bento product tiles */
  categories: Category[]
  /** Bento: up to two products for the tiles next to the hero */
  tileProducts?: Product[]
  onAddToCartSuccess?: () => void
}

// Bento's category tile and the tank's pebbles show this many categories at most
const MAX_CATEGORY_LINKS = 8

// ---------------------------------------------------------------- Aquascape pieces
const LIGHT_BAR_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, #274548 0%, #0a1f22 100%)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.25), 0 6px 14px -6px rgba(2,19,22,.6)'
}
const LIGHT_STRIP_STYLE: React.CSSProperties = {
  background: 'linear-gradient(90deg, rgb(var(--color-primary-200)), #ffffff 30%, #ecfeff 70%, rgb(var(--color-primary-200)))'
}
const TANK_STYLE: React.CSSProperties = {
  borderColor: 'rgba(188,229,223,.95)',
  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.25), 0 44px 70px -34px rgba(2,19,22,.6)'
}
const TANK_GLOW_STYLE: React.CSSProperties = {
  background: 'radial-gradient(90% 60% at 50% -8%, rgb(var(--color-primary-200) / .38) 0%, rgb(var(--color-primary-200) / 0) 62%)'
}
const TANK_STREAKS_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(104deg, rgba(255,255,255,0) 47%, rgba(255,255,255,.10) 51%, rgba(255,255,255,0) 56%), linear-gradient(112deg, rgba(255,255,255,0) 63%, rgba(255,255,255,.07) 66%, rgba(255,255,255,0) 71%)'
}
const TANK_SHEEN_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(255,255,255,.24), rgba(255,255,255,.03))'
}
const SAND_FADE_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(204,187,150,0) 0%, rgba(204,187,150,.5) 58%, rgba(196,178,140,.9) 100%)'
}
const GRAVEL_STYLE: React.CSSProperties = {
  backgroundColor: '#cbb894',
  backgroundImage:
    'radial-gradient(circle at 30% 35%, #a8916f 0 2.5px, transparent 3px), radial-gradient(circle at 70% 65%, #e8dcc4 0 3px, transparent 3.5px), radial-gradient(circle at 50% 50%, #8f7a5c 0 1.8px, transparent 2.2px)',
  backgroundSize: '18px 14px, 26px 18px, 12px 10px'
}
const BUBBLE_STYLE: React.CSSProperties = {
  border: '1.5px solid rgba(255,255,255,.75)',
  background: 'radial-gradient(circle at 32% 30%, rgba(255,255,255,.75) 0 18%, rgba(255,255,255,.08) 62%)'
}
const PEBBLE_SHADOW = 'inset -5px -7px 12px rgba(60,45,25,.22), inset 3px 4px 6px rgba(255,255,255,.6), 0 8px 10px -6px rgba(0,0,0,.55)'
const PEBBLE_TONES = {
  sand: 'radial-gradient(120% 120% at 30% 22%, #f7f2e9 0%, #ddd5c6 50%, #bcb09b 100%)',
  grey: 'radial-gradient(120% 120% at 30% 22%, #f1f3f1 0%, #d2d6d2 50%, #a9afaa 100%)',
  warm: 'radial-gradient(120% 120% at 30% 22%, #f7eee1 0%, #dccbb2 50%, #b7a386 100%)'
}
// Each category gets the next pebble shape (h: larger screens, hPhone: phones)
const PEBBLES: { h: number; hPhone: number; radius: string; tone: keyof typeof PEBBLE_TONES }[] = [
  { h: 60, hPhone: 54, radius: '58% 42% 55% 45% / 62% 58% 42% 38%', tone: 'sand' },
  { h: 54, hPhone: 48, radius: '46% 54% 42% 58% / 56% 46% 54% 44%', tone: 'grey' },
  { h: 64, hPhone: 56, radius: '62% 38% 52% 48% / 50% 62% 38% 50%', tone: 'warm' },
  { h: 56, hPhone: 50, radius: '50% 50% 44% 56% / 60% 52% 48% 40%', tone: 'sand' },
  { h: 66, hPhone: 58, radius: '44% 56% 60% 40% / 58% 42% 58% 42%', tone: 'grey' },
  { h: 58, hPhone: 52, radius: '56% 44% 48% 52% / 48% 58% 42% 52%', tone: 'warm' },
  { h: 54, hPhone: 48, radius: '52% 48% 58% 42% / 60% 50% 50% 40%', tone: 'sand' }
]
// Mouse users only: keyboard users tab through the pebbles, which scroll into view
const PEBBLE_ARROW = 'absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[rgba(2,19,22,.62)] text-white shadow-[0_4px_10px_rgba(0,0,0,.35)] transition-colors hover:bg-[rgba(2,19,22,.8)] [@media(hover:hover)_and_(pointer:fine)]:inline-flex'
// Rising bubble streams (left, distance from the tank bottom in px, size in px)
const BUBBLES_DESKTOP = [
  { x: '76%', y: 160, s: 7 }, { x: '76.6%', y: 204, s: 9 }, { x: '75.8%', y: 256, s: 6 },
  { x: '76.9%', y: 306, s: 11 }, { x: '76.2%', y: 372, s: 8 }, { x: '77.1%', y: 436, s: 12 },
  { x: '76.4%', y: 508, s: 9 }, { x: '88%', y: 430, s: 6 }, { x: '91%', y: 482, s: 10 }, { x: '86%', y: 528, s: 7 }
]
const BUBBLES_MOBILE = [
  { x: '84%', y: 150, s: 6 }, { x: '84.8%', y: 188, s: 8 }, { x: '83.6%', y: 232, s: 5 },
  { x: '85%', y: 276, s: 10 }, { x: '84.2%', y: 334, s: 7 }, { x: '85.4%', y: 392, s: 11 },
  { x: '92%', y: 300, s: 6 }, { x: '90%', y: 352, s: 8 }
]
const SURFACE_LINE = 'M0 10 C 75 2 150 18 225 10 S 375 2 450 10 S 600 18 675 10 S 825 2 900 10 S 1050 18 1200 10'

// The tank's pebble row. It scrolls sideways when the categories don't all fit: touch
// screens swipe it, and since a mouse can't drag a hidden scrollbar, mouse users get
// arrows at the ends while there are pebbles out of view.
function PebbleNav({ categories, labelId }: { categories: Category[]; labelId: string }) {
  const { settings } = useStore()
  const rowRef = useRef<HTMLElement>(null)
  const [more, setMore] = useState({ before: false, after: false })
  const namesKey = categories.map(category => category.name).join('|')

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    let active = true
    const update = () => {
      const before = row.scrollLeft > 4
      const after = row.scrollLeft + row.clientWidth < row.scrollWidth - 4
      setMore(prev => (prev.before === before && prev.after === after ? prev : { before, after }))
    }
    update()
    row.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(row)
    // Pebble widths change once the font has loaded
    document.fonts?.ready.then(() => { if (active) update() }).catch(() => {})
    return () => {
      active = false
      row.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [namesKey])

  const scrollRow = (direction: 1 | -1) => {
    const row = rowRef.current
    if (!row) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollBy({ left: direction * row.clientWidth * 0.7, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <div className="relative flex min-w-0 flex-1">
      <nav
        ref={rowRef}
        aria-labelledby={labelId}
        className="flex min-w-0 flex-1 items-end gap-2 overflow-x-auto pb-1.5 pt-1 [scrollbar-width:none] sm:gap-2.5 [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category, i) => {
          const pebble = PEBBLES[i % PEBBLES.length]
          return (
            <Link
              key={category.id}
              href={categoryHref(category, settings)}
              className="inline-flex h-[var(--pebble-h-phone)] flex-none items-center justify-center whitespace-nowrap px-[18px] text-xs font-bold text-slate-900 transition-transform hover:-translate-y-0.5 sm:h-[var(--pebble-h)] sm:px-6 sm:text-[13px]"
              style={{
                borderRadius: pebble.radius,
                background: PEBBLE_TONES[pebble.tone],
                boxShadow: PEBBLE_SHADOW,
                '--pebble-h': `${pebble.h}px`,
                '--pebble-h-phone': `${pebble.hPhone}px`
              } as React.CSSProperties}
            >
              {category.name}
            </Link>
          )
        })}
      </nav>
      {more.before && (
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => scrollRow(-1)} className={`${PEBBLE_ARROW} left-0`}>
          <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
        </button>
      )}
      {more.after && (
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => scrollRow(1)} className={`${PEBBLE_ARROW} right-0`}>
          <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
        </button>
      )}
    </div>
  )
}

export default function ThemedHero({
  theme,
  badge,
  title,
  subtitle,
  description,
  shopNowHref,
  parentCategories,
  categories,
  tileProducts = [],
  onAddToCartSuccess
}: ThemedHeroProps) {
  const { settings } = useStore()
  const { t, isBangla, toBengaliDigits } = useLanguage()
  const categoryLabelId = useId()

  // Overlay strength from Settings (35% = the look in the approved designs, 0% = none)
  const overlay = Math.min(100, Math.max(0, settings.hero_overlay_opacity ?? 35)) / 100
  const strength = Math.min(1, overlay / 0.35)

  const heroImage = (className: string) =>
    settings.hero_image_url ? (
      // Largest element on the page: preloaded so it appears first
      <Image
        src={settings.hero_image_url}
        alt=""
        fill
        priority
        fetchPriority="high"
        sizes="100vw"
        className={`object-cover ${className}`}
      />
    ) : null

  const shopNow = t('hero.shop_now')
  const browseAll = t('hero.browse_all')
  const categoryLinks = parentCategories.slice(0, MAX_CATEGORY_LINKS)

  // ---------------------------------------------------------------- Minimal
  if (theme === 'minimal') {
    return (
      <section className="px-4 pt-3 sm:px-6 sm:pt-6 lg:px-8">
        <div className="relative mx-auto h-[480px] max-w-7xl overflow-hidden rounded-[8px] bg-[#0a0a0a] sm:h-[560px]">
          {heroImage('object-[center_45%]')}
          <div className="absolute inset-0" style={{ backgroundColor: `rgba(10,10,10,${overlay})` }} />
          <div
            className="absolute inset-0"
            style={{ background: `radial-gradient(ellipse 60% 70% at center, rgba(0,0,0,${0.4 * strength}), rgba(0,0,0,0))` }}
          />
          <div className="relative flex h-full flex-col items-center justify-center gap-4 px-6 py-12 text-center text-white sm:gap-5">
            {badge && (
              <span className="text-[11px] font-medium uppercase tracking-[0.24em] text-white/90 sm:text-xs">{badge}</span>
            )}
            <h1 className="max-w-[820px] text-[32px] font-semibold leading-[1.12] tracking-[-0.02em] sm:text-[56px] sm:leading-[1.08]">
              {title}
              {subtitle && <span className="block font-normal text-white/80">{subtitle}</span>}
            </h1>
            {description && (
              <p className="max-w-[580px] text-[15px] leading-relaxed text-white/90 sm:text-[17px] sm:leading-[1.6]">{description}</p>
            )}
            <Link
              href={shopNowHref}
              className="mt-2 inline-flex h-12 items-center rounded-[4px] bg-white px-8 text-[15px] font-medium text-slate-900 transition-colors hover:bg-slate-100"
            >
              {shopNow}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  // ---------------------------------------------------------------- Editorial
  if (theme === 'editorial') {
    return (
      <section className="relative h-[600px] overflow-hidden bg-[#0c0a09] sm:h-[min(85vh,820px)] sm:min-h-[560px]">
        {heroImage('object-[center_40%]')}
        <div className="absolute inset-0" style={{ backgroundColor: `rgba(12,10,9,${overlay})` }} />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to top, rgba(12,10,9,${0.88 * strength}) 0%, rgba(12,10,9,${0.45 * strength}) 38%, rgba(12,10,9,0) 65%)`
          }}
        />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end gap-4 px-4 pb-12 text-white sm:gap-[22px] sm:px-6 sm:pb-[72px] lg:px-8">
          {badge && (
            <span className="text-[11px] font-medium uppercase tracking-[0.3em] text-white/90 sm:text-xs">{badge}</span>
          )}
          <h1 className="max-w-[940px] text-[42px] font-normal leading-[1.02] tracking-[-0.02em] sm:text-[64px] lg:text-[84px] lg:leading-none">
            {title}
            {subtitle && <span className="block italic text-white/80">{subtitle}</span>}
          </h1>
          {description && (
            <p className="max-w-[520px] text-[15px] leading-relaxed text-white/90 sm:text-[17px] sm:leading-[1.6]">{description}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-7 gap-y-2">
            <Link
              href={shopNowHref}
              className="inline-flex h-[52px] items-center bg-white px-9 text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-900 transition-colors hover:bg-slate-100"
            >
              {shopNow}
            </Link>
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center text-[13px] font-semibold uppercase tracking-[0.14em] text-white underline underline-offset-[6px] transition-colors hover:text-white/80"
            >
              {browseAll}
            </Link>
          </div>
        </div>
      </section>
    )
  }

  // ---------------------------------------------------------------- Bento
  if (theme === 'bento') {
    const tiles = tileProducts.slice(0, 2)
    // bKash is offered at checkout when either bKash option is set up
    const offersBkash = Boolean(settings.bkash_enabled || (settings.bkash_personal_enabled && settings.bkash_personal_number))
    // Delivery text comes from the delivery settings, as on the product page
    // (Bangla digits only on the Bangla site)
    const deliveryText = isBangla
      ? describeDeliveryCharges(settings, true, toBengaliDigits)
      : describeDeliveryCharges(settings)

    return (
      <section className="bg-[#efeff1] px-3 pb-5 pt-3 sm:px-6 sm:pb-10 sm:pt-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 lg:grid-cols-4 lg:grid-rows-[280px_280px] lg:gap-4">
          {/* Hero tile */}
          <div className="relative col-span-2 min-h-[460px] overflow-hidden rounded-[32px] bg-[#09090b] lg:row-span-2 lg:min-h-0">
            {heroImage('object-[30%_center] lg:object-[35%_center]')}
            <div className="absolute inset-0" style={{ backgroundColor: `rgba(9,9,11,${overlay})` }} />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, rgba(9,9,11,${0.85 * strength}) 0%, rgba(9,9,11,${0.35 * strength}) 50%, rgba(9,9,11,0) 75%)`
              }}
            />
            <div className="relative flex h-full flex-col items-start justify-end gap-3 p-6 text-white sm:gap-4 sm:p-9">
              {badge && (
                <span className="rounded-full border border-white/20 bg-white/15 px-2.5 py-[5px] text-[11px] font-semibold sm:px-3 sm:py-1.5 sm:text-xs">
                  {badge}
                </span>
              )}
              <h1 className="text-[34px] font-bold leading-[1.04] tracking-[-0.03em] sm:text-[52px] sm:leading-[1.02]">
                {title}
                {subtitle && <span className="block text-brand-300">{subtitle}</span>}
              </h1>
              {description && (
                <p className="max-w-[460px] text-sm leading-normal text-white/90 sm:text-[15px] sm:leading-[1.55]">{description}</p>
              )}
              <div className="mt-1 flex flex-wrap gap-2.5">
                <Link
                  href={shopNowHref}
                  className="inline-flex h-12 items-center gap-2 rounded-[16px] bg-white px-[22px] text-[15px] font-semibold text-slate-900 transition-colors hover:bg-slate-100"
                >
                  {shopNow}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/products"
                  className="hidden h-12 items-center rounded-[16px] border border-white/20 bg-white/15 px-5 text-[15px] font-semibold text-white transition-colors hover:bg-white/25 sm:inline-flex"
                >
                  {browseAll}
                </Link>
              </div>
            </div>
          </div>

          {/* Two product tiles (cart, wishlist and options work as on every card) */}
          {tiles.map((product) => (
            <ProductCard
              key={product.id}
              variant="tile"
              product={product}
              categories={categories}
              onAddToCartSuccess={onAddToCartSuccess}
            />
          ))}

          {/* Categories */}
          <nav
            aria-labelledby={categoryLabelId}
            className={`col-span-2 flex flex-col gap-3 rounded-[24px] bg-slate-900 p-5 text-white lg:gap-3.5 lg:overflow-hidden lg:p-[22px] ${
              tiles.length === 0 ? 'lg:col-span-2' : 'lg:col-span-1'
            }`}
          >
            <h2 id={categoryLabelId} className="text-xl font-bold tracking-[-0.02em] lg:text-[22px]">
              {isBangla ? 'ক্যাটাগরি অনুযায়ী কিনুন' : 'Shop by category'}
            </h2>
            {categoryLinks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {categoryLinks.map((category) => (
                  <Link
                    key={category.id}
                    href={categoryHref(category, settings)}
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[13px] font-medium text-white transition-colors hover:bg-white/20 lg:py-[7px]"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            )}
            <Link
              href="/products"
              className="mt-auto inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-300 transition-colors hover:text-brand-200"
            >
              {t('nav.all_products')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>

          {/* Delivery and payment */}
          <div
            className={`col-span-2 grid gap-3 lg:gap-4 ${offersBkash ? 'grid-cols-2' : 'grid-cols-1'} ${
              tiles.length < 2
                ? 'lg:col-span-2 lg:grid-rows-1'
                : `lg:col-span-1 lg:grid-cols-1 ${offersBkash ? 'lg:grid-rows-2' : 'lg:grid-rows-1'}`
            }`}
          >
            <div className="flex flex-col gap-1.5 rounded-[24px] bg-brand-700 p-4 text-white lg:p-[18px]">
              <Truck className="h-[22px] w-[22px]" aria-hidden="true" />
              <span className="mt-1 font-display text-[15px] font-bold leading-tight lg:text-[17px]">{t('hero.fast_delivery')}</span>
              <span className="text-xs leading-[1.45] text-white/90 lg:text-[13px]">{deliveryText}</span>
            </div>
            {offersBkash && (
              <div className="flex flex-col gap-1.5 rounded-[24px] bg-white p-4 lg:p-[18px]">
                <Smartphone className="h-[22px] w-[22px] text-brand-700" aria-hidden="true" />
                <span className="mt-1 font-display text-[15px] font-bold leading-tight text-slate-900 lg:text-[17px]">
                  {isBangla ? 'বিকাশে পেমেন্ট করুন' : 'Pay with bKash'}
                </span>
                <span className="text-xs leading-[1.45] text-slate-600 lg:text-[13px]">{t('hero.secure_payment')}</span>
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  // ---------------------------------------------------------------- Aquascape
  return (
    <section className="bg-gradient-to-b from-white to-[#f5fbfc] px-3 pb-[22px] pt-3.5 sm:px-6 sm:pb-11 sm:pt-7 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Aquarium light and its two legs */}
        <div aria-hidden="true" className="relative mx-[6%] h-3 rounded-[6px] sm:mx-[5%] sm:h-3.5 sm:rounded-[7px]" style={LIGHT_BAR_STYLE}>
          <span className="absolute inset-x-2.5 bottom-0.5 h-0.5 rounded-sm sm:inset-x-3.5 sm:h-[3px]" style={LIGHT_STRIP_STYLE} />
        </div>
        <div aria-hidden="true" className="mx-[9%] flex h-2.5 justify-between sm:mx-[8%] sm:h-3">
          <span className="w-1 rounded-b-sm bg-slate-900 sm:w-[5px]" />
          <span className="w-1 rounded-b-sm bg-slate-900 sm:w-[5px]" />
        </div>

        {/* The tank */}
        <div className="relative overflow-hidden rounded-[28px] border-[3px] bg-[#0b2a2e]" style={TANK_STYLE}>
          {heroImage('object-[30%_center] sm:object-[35%_center]')}
          <div aria-hidden="true" className="absolute inset-0" style={TANK_GLOW_STYLE} />
          {overlay > 0.35 && (
            <div aria-hidden="true" className="absolute inset-0" style={{ backgroundColor: `rgba(2,24,28,${overlay - 0.35})` }} />
          )}
          {/* Keeps the text readable: from the top on phones, from the left on larger screens */}
          <div
            aria-hidden="true"
            className="absolute inset-0 sm:hidden"
            style={{
              background: `linear-gradient(180deg, rgba(2,24,28,${0.82 * strength}) 0%, rgba(2,24,28,${0.55 * strength}) 46%, rgba(2,24,28,${0.12 * strength}) 74%)`
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 hidden sm:block"
            style={{
              background: `linear-gradient(90deg, rgba(2,24,28,${0.84 * strength}) 0%, rgba(2,24,28,${0.52 * strength}) 40%, rgba(2,24,28,${0.06 * strength}) 72%)`
            }}
          />
          <div aria-hidden="true" className="absolute inset-0 hidden sm:block" style={TANK_STREAKS_STYLE} />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-6 sm:h-[30px]" style={TANK_SHEEN_STYLE} />
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 20"
            preserveAspectRatio="none"
            className="absolute left-0 top-4 h-3 w-full sm:top-[22px] sm:h-4"
          >
            <path d={SURFACE_LINE} fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="2" />
          </svg>

          {/* Bubbles drift up slowly; they stay still when the device asks for reduced motion */}
          {BUBBLES_DESKTOP.map((bubble, i) => (
            <span
              key={`d${i}`}
              aria-hidden="true"
              className="aq-bubble absolute hidden rounded-full sm:block"
              style={{
                ...BUBBLE_STYLE,
                left: bubble.x,
                bottom: bubble.y,
                width: bubble.s,
                height: bubble.s,
                animationDelay: `${(i * -0.9).toFixed(1)}s`,
                animationDuration: `${6 + (i % 4)}s`
              }}
            />
          ))}
          {BUBBLES_MOBILE.map((bubble, i) => (
            <span
              key={`m${i}`}
              aria-hidden="true"
              className="aq-bubble absolute rounded-full sm:hidden"
              style={{
                ...BUBBLE_STYLE,
                left: bubble.x,
                bottom: bubble.y,
                width: bubble.s,
                height: bubble.s,
                animationDelay: `${(i * -0.9).toFixed(1)}s`,
                animationDuration: `${6 + (i % 4)}s`
              }}
            />
          ))}

          {/* Copy (the bottom 150px is left for the sand and pebbles) */}
          <div className="relative flex min-h-[560px] flex-col items-start gap-3 px-[22px] pb-[150px] pt-[42px] text-white sm:min-h-[600px] sm:max-w-[680px] sm:justify-center sm:gap-4 sm:px-14 sm:pt-16">
            {badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 py-[5px] pl-2 pr-[11px] text-[11px] font-semibold sm:gap-2 sm:py-1.5 sm:pl-2.5 sm:pr-3.5 sm:text-xs">
                <Droplet className="h-[13px] w-[13px] text-brand-200 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                {badge}
              </span>
            )}
            <h1 className="text-[34px] font-extrabold leading-[1.02] sm:text-[60px] sm:leading-none sm:tracking-[-0.015em]">
              {title}
              {subtitle && <span className="block text-brand-300">{subtitle}</span>}
            </h1>
            {description && (
              <p className="text-sm leading-[1.55] text-white/90 sm:max-w-[480px] sm:text-base sm:leading-[1.6]">{description}</p>
            )}
            <div className="mt-1 flex flex-wrap gap-2.5 sm:mt-1.5">
              <Link
                href={shopNowHref}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-[22px] text-[15px] font-bold text-slate-900 shadow-[0_10px_20px_-10px_rgba(0,0,0,.6)] transition-colors hover:bg-slate-50 sm:h-[50px] sm:px-6"
              >
                {shopNow}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/products"
                className="hidden h-[50px] items-center rounded-full border border-white/30 bg-white/15 px-[22px] text-[15px] font-semibold text-white transition-colors hover:bg-white/25 sm:inline-flex"
              >
                {browseAll}
              </Link>
            </div>
          </div>

          {/* Sand, gravel and the categories as pebbles */}
          <div className="absolute inset-x-0 bottom-0 h-[132px] sm:h-[150px]">
            <div aria-hidden="true" className="absolute inset-0" style={SAND_FADE_STYLE} />
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 sm:h-14" style={GRAVEL_STYLE} />
            {categoryLinks.length > 0 && (
              <>
                <span
                  id={categoryLabelId}
                  className="absolute bottom-[84px] left-[18px] inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.65)] sm:bottom-[98px] sm:left-9 sm:text-xs"
                >
                  {isBangla ? 'ক্যাটাগরি অনুযায়ী কিনুন' : 'Shop by category'}
                  <ArrowDown className="h-[13px] w-[13px] sm:h-3.5 sm:w-3.5" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <div className="absolute inset-x-0 bottom-1.5 flex items-end gap-2.5 px-4 sm:bottom-2 sm:px-8">
                  <PebbleNav categories={categoryLinks} labelId={categoryLabelId} />
                  <Link
                    href="/products"
                    className="mb-1.5 hidden min-h-11 flex-none items-center gap-1.5 rounded-full bg-[rgba(2,19,22,.62)] px-4 text-[13px] font-bold text-white transition-colors hover:bg-[rgba(2,19,22,.8)] lg:inline-flex"
                  >
                    {t('nav.all_products')}
                    <ArrowRight className="h-[15px] w-[15px]" strokeWidth={2.25} aria-hidden="true" />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
