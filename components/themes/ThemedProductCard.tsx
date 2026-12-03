'use client'

// Product card for the Minimal, Editorial, Bento and Aquascape themes. ProductCard
// keeps the cart, wishlist and variant-picker logic and renders this in place of
// the Classic card, so every theme adds to the cart the same way.

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Heart, Plus } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import type { Product } from '@/components/ProductCard'
import type { StorefrontThemeId } from '@/utils/storefront-themes'

export type ThemedCardTheme = Exclude<StorefrontThemeId, 'classic'>

export interface ThemedProductCardProps {
  theme: ThemedCardTheme
  /** "tile": the compact product tile in the Bento home-page grid */
  variant?: 'card' | 'tile'
  product: Product
  cardImage: string
  categoryName: string
  hasDiscount: boolean
  isAvailable: boolean
  isFavorited: boolean
  guestToast: boolean
  onWishlistClick: (e: React.MouseEvent) => void
  onCartClick: (e: React.MouseEvent) => void
  /** The variant picker (popover on larger screens, bottom sheet on phones), kept next to the add button */
  variantPopover: React.ReactNode
}

const IMAGE_SIZES = '(max-width: 1024px) 50vw, 300px'

// Aquascape: a glass jar with an arched top. Percentage corners keep the arch round
// (rounded-full mixed with small corners would make the browser shrink every corner).
const JAR_STYLE: React.CSSProperties = {
  borderRadius: '50% 50% 28px 28px / 40% 40% 28px 28px',
  background: 'linear-gradient(180deg, #fbfefe 0%, #e8f7f4 52%, #d5efeb 100%)',
  boxShadow: 'inset 0 0 0 5px rgba(255,255,255,.45), 0 22px 34px -22px rgba(2,19,22,.5)'
}
const JAR_SAND_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(214,199,172,0) 0%, rgba(214,199,172,.9) 70%, #cfbf9f 100%)'
}
const JAR_GLINT_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, rgba(255,255,255,.95), rgba(255,255,255,0))'
}
const SALE_BUBBLE_STYLE: React.CSSProperties = {
  background: 'radial-gradient(circle at 32% 26%, rgba(255,255,255,.6) 0, rgba(255,255,255,0) 32%), rgb(var(--color-primary-700))',
  boxShadow: 'inset 0 -3px 6px rgba(0,0,0,.22), 0 8px 14px -8px rgba(2,19,22,.6)'
}
const ADD_BUBBLE_STYLE: React.CSSProperties = {
  background: 'radial-gradient(circle at 32% 26%, rgba(255,255,255,.5) 0, rgba(255,255,255,0) 34%), rgb(var(--color-primary-700))',
  boxShadow: 'inset 0 -3px 5px rgba(0,0,0,.22), 0 8px 14px -8px rgb(var(--color-primary-700) / 0.8)'
}

function WishlistButton({
  productName,
  isFavorited,
  onClick,
  className,
  circleClassName,
  iconClassName,
  strokeWidth
}: {
  productName: string
  isFavorited: boolean
  onClick: (e: React.MouseEvent) => void
  className: string
  circleClassName: string
  iconClassName: string
  strokeWidth: number
}) {
  return (
    // 44px touch target around a smaller white circle
    <button
      type="button"
      onClick={onClick}
      className={`z-10 flex h-11 w-11 items-center justify-center ${className}`}
      aria-label={isFavorited ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      aria-pressed={isFavorited}
      title={isFavorited ? 'Remove from wishlist' : 'Add to wishlist'}
    >
      <span className={`flex items-center justify-center rounded-full bg-white transition hover:text-pink-600 ${circleClassName}`}>
        <Heart
          className={`${iconClassName} ${isFavorited ? 'fill-pink-600 text-pink-600' : ''}`}
          strokeWidth={strokeWidth}
          aria-hidden="true"
        />
      </span>
    </button>
  )
}

export default function ThemedProductCard({
  theme,
  variant = 'card',
  product,
  cardImage,
  categoryName,
  hasDiscount,
  isAvailable,
  isFavorited,
  guestToast,
  onWishlistClick,
  onCartClick,
  variantPopover
}: ThemedProductCardProps) {
  const { t, isBangla, toBengaliDigits } = useLanguage()

  const href = `/product/${product.slug}`
  const price = `৳${Number(product.price).toLocaleString()}`
  const oldPrice = hasDiscount ? `৳${Number(product.old_price).toLocaleString()}` : ''
  const offPercent = hasDiscount ? Math.max(1, Math.round((1 - Number(product.price) / Number(product.old_price)) * 100)) : 0
  const offLabel = `−${isBangla ? toBengaliDigits(offPercent) : offPercent}%`
  const saleLabel = isBangla ? 'ছাড়' : 'Sale'
  const addLabel = `${t('product.add_to_cart')}: ${product.name}`
  const soldOutText = t('product.out_of_stock')

  const wishlistProps = { productName: product.name, isFavorited, onClick: onWishlistClick }

  const toast = guestToast ? (
    <div className="absolute inset-x-3 bottom-3 z-20 rounded-xl bg-slate-900/90 p-2 text-center text-[10px] font-bold text-white animate-in fade-in">
      {isBangla ? 'পছন্দের তালিকায় যুক্ত হয়েছে! স্থায়ীভাবে রাখতে লগইন করুন।' : 'Saved to wishlist! Sign in to save permanently.'}
    </div>
  ) : null

  const soldOutVeil = (pillClassName: string) =>
    isAvailable ? null : (
      <div className="absolute inset-0 flex items-center justify-center bg-white/45">
        <span className={pillClassName}>{soldOutText}</span>
      </div>
    )

  const soldOutChip = (
    <span className="inline-flex rounded-full border border-red-100 bg-red-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-red-600 sm:text-[11px]">
      {soldOutText}
    </span>
  )

  // ---------------------------------------------------------------- Minimal
  if (theme === 'minimal') {
    return (
      <div className="group relative flex min-w-0 flex-col gap-2.5 sm:gap-3">
        <Link href={href} className="relative block aspect-square overflow-hidden rounded-[6px] bg-slate-100">
          <Image
            src={cardImage}
            alt={product.name}
            fill
            sizes={IMAGE_SIZES}
            className="object-contain p-2.5 transition-transform duration-500 group-hover:scale-[1.03] sm:p-3.5"
          />
          {hasDiscount && (
            <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-900 sm:left-3 sm:top-3 sm:px-2.5 sm:text-xs">
              {saleLabel}
            </span>
          )}
          {soldOutVeil('rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-slate-900 shadow-sm sm:text-xs')}
          {toast}
        </Link>
        <WishlistButton
          {...wishlistProps}
          className="absolute right-0 top-0 text-slate-700 sm:right-1 sm:top-1"
          circleClassName="h-[30px] w-[30px] sm:h-8 sm:w-8"
          iconClassName="h-[15px] w-[15px] sm:h-4 sm:w-4"
          strokeWidth={1.75}
        />

        <div className="flex flex-col gap-[3px] sm:gap-1">
          <p className="truncate text-xs text-slate-500">{categoryName}</p>
          <Link href={href}>
            <h3 className="line-clamp-2 min-h-[2.7em] text-sm font-medium leading-[1.35] text-slate-900 transition-colors hover:text-slate-600 sm:text-[15px]">
              {product.name}
            </h3>
          </Link>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 sm:gap-x-2">
            <span className="text-sm font-semibold text-slate-900 sm:text-[15px]">{price}</span>
            {hasDiscount && <span className="text-[13px] text-slate-500 line-through sm:text-sm">{oldPrice}</span>}
          </div>
        </div>

        <div className="relative mt-auto">
          {isAvailable ? (
            <button
              type="button"
              onClick={onCartClick}
              aria-label={addLabel}
              className="h-11 w-full rounded-[4px] border border-slate-900 bg-white text-[13px] font-medium text-slate-900 transition-colors hover:bg-slate-900 hover:text-white sm:text-sm"
            >
              {t('product.add_to_cart')}
            </button>
          ) : (
            <span className="flex h-11 w-full items-center justify-center rounded-[4px] border border-slate-200 text-[13px] font-medium text-slate-400 sm:text-sm">
              {soldOutText}
            </span>
          )}
          {variantPopover}
        </div>
      </div>
    )
  }

  // ---------------------------------------------------------------- Editorial
  if (theme === 'editorial') {
    return (
      <div className="group relative flex min-w-0 flex-col">
        <Link href={href} className="relative block aspect-[4/5] overflow-hidden bg-slate-100">
          <Image
            src={cardImage}
            alt={product.name}
            fill
            sizes={IMAGE_SIZES}
            className="object-contain p-3 transition-transform duration-700 group-hover:scale-[1.03] sm:p-[18px]"
          />
          {hasDiscount && (
            <span className="absolute left-2 top-2 bg-white px-[7px] py-[3px] text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-900 sm:left-3 sm:top-3 sm:px-2 sm:py-1 sm:text-[11px]">
              {saleLabel}
            </span>
          )}
          {soldOutVeil('bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-900 sm:text-[11px]')}
          {toast}
        </Link>
        <WishlistButton
          {...wishlistProps}
          className="absolute right-0 top-0 text-slate-800 sm:right-1 sm:top-1"
          circleClassName="h-[30px] w-[30px] sm:h-8 sm:w-8"
          iconClassName="h-[15px] w-[15px] sm:h-4 sm:w-4"
          strokeWidth={1.5}
        />

        <div className="mt-3 flex flex-col gap-[5px] sm:mt-3.5 sm:gap-1.5">
          <p className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500 sm:text-[11px] sm:tracking-[0.18em]">
            {categoryName}
          </p>
          <Link href={href}>
            <h3 className="line-clamp-2 min-h-[2.5em] text-base font-medium leading-[1.25] text-slate-900 transition-colors hover:text-slate-600 sm:text-[19px]">
              {product.name}
            </h3>
          </Link>
          <div className="flex flex-wrap items-baseline gap-x-1.5 sm:gap-x-2">
            <span className="text-[13px] font-medium text-slate-900 sm:text-sm">{price}</span>
            {hasDiscount && <span className="text-xs text-slate-500 line-through sm:text-[13px]">{oldPrice}</span>}
          </div>
        </div>

        <div className="relative mt-auto pt-1 sm:pt-1.5">
          {isAvailable ? (
            <button
              type="button"
              onClick={onCartClick}
              aria-label={addLabel}
              className="inline-flex h-11 items-center text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-900 underline underline-offset-[6px] transition-colors hover:text-brand-700 sm:text-xs"
            >
              {t('product.add_to_cart')}
            </button>
          ) : (
            <span className="inline-flex h-11 items-center text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 sm:text-xs">
              {soldOutText}
            </span>
          )}
          {variantPopover}
        </div>
      </div>
    )
  }

  // ---------------------------------------------------------------- Bento
  if (theme === 'bento') {
    const addButton = (
      <div className="relative flex-none">
        {isAvailable ? (
          <button
            type="button"
            onClick={onCartClick}
            aria-label={addLabel}
            className="grid h-11 w-11 place-items-center rounded-full bg-slate-900 text-white transition-colors hover:bg-brand-700"
          >
            <Plus className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
          </button>
        ) : (
          soldOutChip
        )}
        {variantPopover}
      </div>
    )

    // Compact tile for the home-page grid: badge row, image that fills the tile, one-line name
    if (variant === 'tile') {
      const tileBadge = hasDiscount ? (
        <span className="rounded-full bg-brand-700 px-2.5 py-[5px] font-display text-xs font-bold text-white lg:text-[13px]">{offLabel}</span>
      ) : product.is_featured ? (
        <span className="rounded-full bg-slate-100 px-2.5 py-[5px] text-[11px] font-semibold text-slate-700 lg:text-xs">
          {isBangla ? 'ফিচার্ড' : 'Featured'}
        </span>
      ) : null

      return (
        <div className="relative flex min-w-0 flex-col gap-2 rounded-[24px] bg-white p-2.5 lg:p-3.5">
          <div className="hidden min-h-8 items-center justify-between lg:flex">
            {tileBadge || <span />}
            <WishlistButton
              {...wishlistProps}
              className="-my-1.5 -mr-1.5 text-slate-800"
              circleClassName="h-8 w-8 bg-slate-100"
              iconClassName="h-[15px] w-[15px]"
              strokeWidth={2}
            />
          </div>
          <Link
            href={href}
            className="relative block aspect-square overflow-hidden rounded-[16px] bg-slate-100 lg:aspect-auto lg:min-h-[120px] lg:flex-1"
          >
            <Image src={cardImage} alt={product.name} fill sizes={IMAGE_SIZES} className="object-contain p-2" />
            {tileBadge && <span className="absolute left-2 top-2 lg:hidden">{tileBadge}</span>}
            {soldOutVeil('rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-900 shadow-sm')}
            {toast}
          </Link>
          <div className="flex items-center justify-between gap-2 px-1 lg:px-0">
            <div className="min-w-0">
              <Link href={href}>
                <h3 className="truncate text-sm font-semibold text-slate-900 lg:text-[15px]">{product.name}</h3>
              </Link>
              <p className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="font-display text-[17px] font-bold text-slate-900 lg:text-lg">{price}</span>
                {hasDiscount && <span className="text-xs text-slate-600 line-through">{oldPrice}</span>}
              </p>
            </div>
            {addButton}
          </div>
        </div>
      )
    }

    return (
      <div className="group relative flex min-w-0 flex-col rounded-[24px] border border-slate-200 bg-white p-2.5 transition-shadow hover:shadow-lg">
        <Link href={href} className="relative block aspect-square overflow-hidden rounded-[16px] bg-slate-100">
          <Image
            src={cardImage}
            alt={product.name}
            fill
            sizes={IMAGE_SIZES}
            className="object-contain p-2.5 transition-transform duration-500 group-hover:scale-105"
          />
          {hasDiscount && (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-brand-700 px-2.5 py-1 font-display text-xs font-bold text-white sm:text-[13px]">
              {offLabel}
            </span>
          )}
          {soldOutVeil('rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-900 shadow-sm')}
          {toast}
        </Link>
        <WishlistButton
          {...wishlistProps}
          className="absolute right-2 top-2 text-slate-800 sm:right-3 sm:top-3"
          circleClassName="h-[34px] w-[34px] shadow-[0_1px_2px_rgba(0,0,0,.08)]"
          iconClassName="h-4 w-4"
          strokeWidth={2}
        />

        <div className="flex flex-1 flex-col gap-1 px-1 pb-0.5 pt-3 sm:px-1.5">
          <p className="truncate text-xs text-slate-600">{categoryName}</p>
          <Link href={href}>
            <h3 className="line-clamp-2 min-h-[2.6em] text-[15px] font-semibold leading-[1.3] text-slate-900 transition-colors hover:text-brand-700 sm:text-base">
              {product.name}
            </h3>
          </Link>
          <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            <div className="flex min-w-0 flex-col">
              <span className="font-display text-[17px] font-bold leading-tight text-slate-900 sm:text-xl">{price}</span>
              {hasDiscount && <span className="text-xs text-slate-600 line-through sm:text-[13px]">{oldPrice}</span>}
            </div>
            {addButton}
          </div>
        </div>
      </div>
    )
  }

  // ---------------------------------------------------------------- Aquascape
  return (
    <div className="group relative flex min-w-0 flex-col gap-3 sm:gap-3.5">
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden border border-white" style={JAR_STYLE}>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[15%]" style={JAR_SAND_STYLE} />
        <span className="absolute bottom-[7%] left-[9%] h-[70%] w-[82%] transition-transform duration-500 group-hover:-translate-y-1">
          <Image src={cardImage} alt={product.name} fill sizes={IMAGE_SIZES} className="object-contain object-bottom" />
        </span>
        <span aria-hidden="true" className="absolute left-[11%] top-[16%] h-[34%] w-1.5 rounded-full sm:w-2" style={JAR_GLINT_STYLE} />
        {hasDiscount && (
          <span
            className="absolute right-[8%] top-[25%] grid h-10 w-10 place-items-center rounded-full font-display text-[13px] font-extrabold text-white sm:right-[9%] sm:h-[50px] sm:w-[50px] sm:text-sm"
            style={SALE_BUBBLE_STYLE}
          >
            {offLabel}
          </span>
        )}
        {soldOutVeil('rounded-full bg-white/95 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-900 shadow sm:text-xs')}
        {toast}
      </Link>
      <WishlistButton
        {...wishlistProps}
        className="absolute left-1/2 top-0.5 -ml-[22px] text-slate-800 sm:top-1"
        circleClassName="h-[30px] w-[30px] shadow-[0_4px_10px_-4px_rgba(2,19,22,.35)] sm:h-[34px] sm:w-[34px]"
        iconClassName="h-3.5 w-3.5 sm:h-4 sm:w-4"
        strokeWidth={2}
      />

      <div className="flex flex-1 flex-col gap-1 px-0.5 sm:gap-1.5 sm:px-1">
        <p className="truncate text-[11px] text-slate-600 sm:text-xs">{categoryName}</p>
        <Link href={href}>
          <h3 className="line-clamp-2 min-h-[2.5em] text-[15px] font-semibold leading-[1.25] text-slate-900 transition-colors hover:text-brand-700 sm:text-lg">
            {product.name}
          </h3>
        </Link>
        <div className="mt-auto flex items-center justify-between gap-1.5 pt-0.5 sm:gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 sm:gap-x-2">
            {/* Price tag with a punched hole */}
            <span className="inline-flex items-center gap-1.5 rounded-[9px] border border-slate-200 bg-white py-[3px] pl-[7px] pr-[9px] shadow-[0_2px_4px_-2px_rgba(2,19,22,.2)] sm:gap-2 sm:rounded-[10px] sm:py-1 sm:pl-[9px] sm:pr-3">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#e9f7f5] shadow-[inset_0_1px_1.5px_rgba(2,19,22,.35)] sm:h-[7px] sm:w-[7px]" />
              <span className="font-display text-base font-bold leading-[1.25] text-slate-900 sm:text-[19px]">{price}</span>
            </span>
            {hasDiscount && <span className="text-xs text-slate-600 line-through sm:text-[13px] sm:text-slate-500">{oldPrice}</span>}
          </div>
          <div className="relative flex-none">
            {isAvailable ? (
              <button
                type="button"
                onClick={onCartClick}
                aria-label={addLabel}
                className="grid h-11 w-11 place-items-center rounded-full text-white transition hover:brightness-110 sm:h-[46px] sm:w-[46px]"
                style={ADD_BUBBLE_STYLE}
              >
                <Plus className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={2.5} aria-hidden="true" />
              </button>
            ) : (
              soldOutChip
            )}
            {variantPopover}
          </div>
        </div>
      </div>
    </div>
  )
}
