'use client'

// Home-page collection sections (Featured, Trending, Best Sellers) for the
// Minimal, Editorial, Bento and Aquascape themes: a heading and four product
// cards, no carousel. Classic keeps components/ShowcaseSection.tsx as it is.

import React from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronDown, ChevronsDown, Waves } from 'lucide-react'
import ProductCard, { type Product, type Category } from '@/components/ProductCard'
import { useLanguage } from '@/context/LanguageContext'
import type { ThemedCardTheme } from '@/components/themes/ThemedProductCard'

export type ShowcaseType = 'featured' | 'trending' | 'best_seller'

interface ThemedShowcaseProps {
  theme: ThemedCardTheme
  title: string
  badgeText: string
  type: ShowcaseType
  viewAllHref: string
  products: Product[]
  categories: Category[]
}

const CARD_COUNT = 4

interface LightRay {
  left: string
  width: number
  height: string
  opacity: number
  alpha: number
}

// Aquascape: the home page reads like a tank from top to bottom. Each section
// takes its water colour from its type and draws its own wave edge over the
// section above, so it never needs to know which section that is.
const WATER: Record<ShowcaseType, {
  color: string
  glow: string
  wave: string
  rays: LightRay[]
  depth: { en: string; bn: string }
  Icon: typeof Waves
}> = {
  featured: {
    color: '#e9f7f5',
    glow: 'radial-gradient(40% 30% at 18% 0%, rgba(255,255,255,.75), rgba(255,255,255,0) 70%), radial-gradient(30% 24% at 72% 0%, rgba(255,255,255,.65), rgba(255,255,255,0) 70%)',
    wave: 'M0 14 C 120 2 240 2 360 12 S 600 24 720 14 S 960 2 1080 10 S 1320 22 1440 12 V24 H0 Z',
    rays: [
      { left: '7%', width: 160, height: '82%', opacity: 0.5, alpha: 0.8 },
      { left: '35%', width: 90, height: '70%', opacity: 0.45, alpha: 0.8 },
      { left: '61%', width: 210, height: '88%', opacity: 0.35, alpha: 0.8 },
      { left: '87%', width: 110, height: '64%', opacity: 0.4, alpha: 0.8 }
    ],
    depth: { en: 'Surface', bn: 'উপরিতল' },
    Icon: Waves
  },
  trending: {
    color: '#def3f0',
    glow: 'radial-gradient(36% 28% at 62% 0%, rgba(255,255,255,.55), rgba(255,255,255,0) 70%)',
    wave: 'M0 12 C 130 22 250 4 380 10 S 640 22 780 12 S 1020 2 1160 10 S 1360 20 1440 10 V24 H0 Z',
    rays: [
      { left: '14%', width: 130, height: '72%', opacity: 0.32, alpha: 0.75 },
      { left: '48%', width: 180, height: '66%', opacity: 0.28, alpha: 0.75 },
      { left: '80%', width: 100, height: '58%', opacity: 0.3, alpha: 0.75 }
    ],
    depth: { en: 'Mid water', bn: 'মাঝ পানি' },
    Icon: ChevronDown
  },
  best_seller: {
    color: '#d3eeea',
    glow: 'radial-gradient(34% 26% at 30% 0%, rgba(255,255,255,.4), rgba(255,255,255,0) 70%)',
    wave: 'M0 10 C 140 22 260 22 380 12 S 620 0 760 10 S 1000 22 1120 14 S 1340 2 1440 12 V24 H0 Z',
    rays: [
      { left: '22%', width: 120, height: '60%', opacity: 0.25, alpha: 0.7 },
      { left: '70%', width: 170, height: '55%', opacity: 0.2, alpha: 0.7 }
    ],
    depth: { en: 'Deep water', bn: 'গভীর পানি' },
    Icon: ChevronsDown
  }
}

export default function ThemedShowcase({
  theme,
  title,
  badgeText,
  type,
  viewAllHref,
  products,
  categories
}: ThemedShowcaseProps) {
  const { t, isBangla } = useLanguage()
  const viewAll = t('product.view_all')

  const cards = products.slice(0, CARD_COUNT).map((product) => (
    <ProductCard key={product.id} product={product} categories={categories} />
  ))

  // ---------------------------------------------------------------- Minimal
  if (theme === 'minimal') {
    return (
      <section className="pt-10 sm:pt-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 sm:gap-7 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-[13px] text-slate-500">{badgeText}</span>
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 sm:text-[30px] sm:leading-9">{title}</h2>
            </div>
            <Link
              href={viewAllHref}
              className="inline-flex min-h-11 flex-none items-center gap-1.5 text-sm font-medium text-slate-900 underline underline-offset-4 transition-colors hover:text-slate-600"
            >
              {viewAll}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10">{cards}</div>
        </div>
      </section>
    )
  }

  // ---------------------------------------------------------------- Editorial
  if (theme === 'editorial') {
    // Best Sellers sit on a light band, as in the approved design
    const isBand = type === 'best_seller'
    return (
      <section className={isBand ? 'mt-14 border-y border-slate-200 bg-slate-50 py-14 sm:mt-24 sm:py-24' : 'pt-14 sm:pt-24'}>
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:gap-12 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-2 text-center sm:gap-3">
            <span className="text-[11px] font-medium uppercase tracking-[0.3em] text-slate-500">{badgeText}</span>
            <h2 className="text-[32px] font-normal leading-[1.1] tracking-[-0.01em] text-slate-900 sm:text-[44px]">{title}</h2>
            <Link
              href={viewAllHref}
              className="inline-flex min-h-11 items-center text-xs font-semibold uppercase tracking-[0.16em] text-slate-900 underline underline-offset-[6px] transition-colors hover:text-brand-700"
            >
              {viewAll}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-10 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-14">{cards}</div>
        </div>
      </section>
    )
  }

  // ---------------------------------------------------------------- Bento
  // (the grey canvas around all Bento sections is drawn by the home page)
  if (theme === 'bento') {
    return (
      <section className="flex flex-col gap-4 sm:gap-6">
        <div className="flex items-end justify-between gap-3 px-1 sm:flex-wrap sm:items-center sm:gap-4 sm:px-0">
          <div className="flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <h2 className="text-[26px] font-bold leading-[1.1] tracking-[-0.03em] text-slate-900 sm:text-[34px]">{title}</h2>
            <span className="rounded-full bg-white px-2.5 py-[5px] text-[11px] font-semibold text-slate-700 sm:px-3 sm:py-1.5 sm:text-xs">
              {badgeText}
            </span>
          </div>
          <Link
            href={viewAllHref}
            className="inline-flex h-11 flex-none items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-slate-900 transition-colors hover:bg-slate-900 hover:text-white sm:px-[18px] sm:text-sm"
          >
            {viewAll}
            <ArrowRight className="hidden h-4 w-4 sm:block" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">{cards}</div>
      </section>
    )
  }

  // ---------------------------------------------------------------- Aquascape
  const water = WATER[type]
  const DepthIcon = water.Icon
  return (
    <section
      className="relative pb-[72px] pt-10 sm:pb-[104px] sm:pt-16"
      style={{ background: `${water.glow}, ${water.color}` }}
    >
      {/* Wave edge drawn over the bottom of the section above */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 24"
        preserveAspectRatio="none"
        className="absolute left-0 top-[-15px] block h-4 w-full sm:top-[-23px] sm:h-6"
      >
        <path d={water.wave} fill={water.color} />
      </svg>
      {/* Light rays from the surface */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {water.rays.map((ray) => (
          <span
            key={ray.left}
            className="absolute top-[-40px] skew-x-[-14deg]"
            style={{
              left: ray.left,
              width: ray.width,
              height: ray.height,
              opacity: ray.opacity,
              background: `linear-gradient(180deg, rgba(255,255,255,${ray.alpha}) 0%, rgba(255,255,255,0) 100%)`
            }}
          />
        ))}
      </div>

      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-3 sm:gap-9 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col items-start gap-2 sm:gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-white bg-white/75 py-[5px] pl-[9px] pr-3 text-[11px] font-bold text-slate-700 sm:text-xs">
              <DepthIcon className="h-4 w-4 text-brand-700" aria-hidden="true" />
              {isBangla ? water.depth.bn : water.depth.en} · {badgeText}
            </span>
            <h2 className="text-[28px] font-extrabold leading-[1.05] text-slate-900 sm:text-[44px]">{title}</h2>
          </div>
          <Link
            href={viewAllHref}
            className="inline-flex h-11 flex-none items-center gap-1.5 rounded-full bg-white px-5 text-sm font-bold text-slate-900 shadow-[0_8px_18px_-10px_rgba(2,19,22,.35)] transition-colors hover:bg-slate-900 hover:text-white sm:h-[46px]"
          >
            {viewAll}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-[18px] lg:grid-cols-4 lg:gap-6">{cards}</div>
      </div>
    </section>
  )
}
