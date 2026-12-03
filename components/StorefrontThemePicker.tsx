'use client'

import React from 'react'
import { Check, ExternalLink, Eye } from 'lucide-react'
import { STOREFRONT_THEMES, type StorefrontThemeId } from '@/utils/storefront-themes'

interface StorefrontThemePickerProps {
  value: StorefrontThemeId
  /** The theme customers see now (the last saved one) */
  liveTheme: StorefrontThemeId
  onChange: (theme: StorefrontThemeId) => void
}

// The dashboard always renders in the Classic look, so these small previews use
// inline styles (fonts, greys, corners) instead of the storefront's theme variables.

const FRAUNCES = 'var(--font-fraunces), Georgia, serif'
const GROTESK = 'var(--font-space-grotesk), ui-sans-serif, system-ui, sans-serif'
const BALOO = "var(--font-baloo), 'Noto Sans Bengali', ui-sans-serif, system-ui, sans-serif"

/** A small potted-plant drawing standing in for a product photo */
function PlantGlyph({ height }: { height: number }) {
  return (
    <svg viewBox="0 0 40 40" height={height} width="100%" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <path d="M20 30 C20 22 20 16 20 10" stroke="#3f7d4e" strokeWidth="1.6" fill="none" />
      <path d="M20 22 C12 21 9 15 9 10 C15 11 19 15 20 22Z" fill="#4f9a5f" />
      <path d="M20 18 C27 17 31 12 31 7 C25 8 21 12 20 18Z" fill="#6fb77c" />
      <path d="M20 26 C26 26 30 22 32 18 C26 18 22 21 20 26Z" fill="#3f8a52" />
      <path d="M13 30 H27 L25 38 H15 Z" fill="#b98a5e" />
    </svg>
  )
}

function ThemeSample({ id }: { id: StorefrontThemeId }) {
  const brand = 'rgb(var(--color-primary-600))'
  const brandDark = 'rgb(var(--color-primary-700))'

  if (id === 'minimal') {
    return (
      <span className="flex h-[132px] w-full items-center justify-between gap-3 border-b px-[18px] py-[14px]" style={{ background: '#ffffff', borderColor: '#e5e5e5' }}>
        <span style={{ fontSize: 52, lineHeight: 1, fontWeight: 600, letterSpacing: '-0.04em', color: '#171717' }}>Aa</span>
        <span className="flex w-[104px] flex-col gap-[5px]">
          <span className="block p-1" style={{ borderRadius: 4, background: '#f5f5f5' }}><PlantGlyph height={52} /></span>
          <span style={{ fontSize: 9, color: '#262626' }}>Echinodorus Red Rubin</span>
          <span className="block text-center" style={{ borderRadius: 4, border: '1px solid #171717', color: '#171717', padding: '3px 0', fontSize: 8, fontWeight: 500 }}>Add to cart</span>
        </span>
      </span>
    )
  }

  if (id === 'editorial') {
    return (
      <span className="flex h-[132px] w-full items-center justify-between gap-3 border-b px-[18px] py-[14px]" style={{ background: '#fafaf9', borderColor: '#e7e5e4' }}>
        <span style={{ fontFamily: FRAUNCES, fontSize: 54, lineHeight: 1, fontWeight: 500, color: '#1c1917' }}>Aa</span>
        <span className="flex w-[84px] flex-col gap-1">
          <span className="block p-1" style={{ background: '#f5f5f4' }}><PlantGlyph height={62} /></span>
          <span style={{ fontFamily: FRAUNCES, fontSize: 10, fontWeight: 500, color: '#1c1917' }}>Red Rubin</span>
          <span style={{ fontSize: 7, fontWeight: 600, letterSpacing: '0.14em', textDecoration: 'underline', color: '#1c1917' }}>ADD TO CART</span>
        </span>
      </span>
    )
  }

  if (id === 'bento') {
    return (
      <span className="flex h-[132px] w-full items-center justify-between gap-3 border-b px-[18px] py-[14px]" style={{ background: '#efeff1', borderColor: '#e4e4e7' }}>
        <span style={{ fontFamily: GROTESK, fontSize: 52, lineHeight: 1, fontWeight: 700, letterSpacing: '-0.04em', color: '#18181b' }}>Aa</span>
        <span className="flex w-[104px] flex-col gap-1.5 p-1.5" style={{ borderRadius: 18, border: '1px solid #e4e4e7', background: '#ffffff' }}>
          <span className="block p-1" style={{ borderRadius: 12, background: '#f4f4f5' }}><PlantGlyph height={46} /></span>
          <span className="flex items-center justify-between px-0.5">
            <span style={{ fontFamily: GROTESK, fontSize: 11, fontWeight: 700, color: '#18181b' }}>৳250</span>
            <span className="grid place-items-center" style={{ width: 20, height: 20, borderRadius: 9999, background: '#18181b', color: '#ffffff', fontSize: 13, lineHeight: 1 }}>+</span>
          </span>
        </span>
      </span>
    )
  }

  if (id === 'aquascape') {
    return (
      <span
        className="flex h-[132px] w-full items-center justify-between gap-3 border-b px-[18px] py-[14px]"
        style={{ background: 'linear-gradient(180deg, #e9f7f5 0%, #d3eeea 80%, #d9cbb1 80%, #cbb894 94%, #3a2b1f 94%)', borderColor: '#d8ebed' }}
      >
        <span className="flex items-baseline gap-1.5">
          <span style={{ fontFamily: BALOO, fontSize: 52, lineHeight: 1, fontWeight: 700, color: '#0a1f22' }}>Aa</span>
          <span lang="bn" style={{ fontFamily: BALOO, fontSize: 40, lineHeight: 1, fontWeight: 700, color: '#0a1f22' }}>আ</span>
        </span>
        <span className="flex w-[84px] flex-col items-center gap-[5px]">
          <span
            className="relative block overflow-hidden"
            style={{
              width: 60,
              height: 75,
              borderRadius: '50% 50% 12px 12px / 40% 40% 12px 12px',
              border: '1px solid #ffffff',
              background: 'linear-gradient(180deg, #fbfefe 0%, #e8f7f4 52%, #d5efeb 100%)',
              boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.45), 0 10px 16px -10px rgba(2,19,22,.5)'
            }}
          >
            <span className="absolute inset-x-0 bottom-0" style={{ height: '15%', background: 'linear-gradient(180deg, rgba(214,199,172,0) 0%, rgba(214,199,172,.9) 70%, #cfbf9f 100%)' }} />
            <span className="absolute" style={{ left: '9%', bottom: '7%', width: '82%', height: '70%' }}><PlantGlyph height={52} /></span>
          </span>
          <span className="flex w-full items-center justify-between">
            <span style={{ borderRadius: 6, background: '#ffffff', border: '1px solid #d8ebed', padding: '1px 6px', fontFamily: BALOO, fontSize: 11, fontWeight: 700, color: '#0a1f22' }}>৳250</span>
            <span
              className="grid place-items-center"
              style={{ width: 20, height: 20, borderRadius: 9999, background: `radial-gradient(circle at 32% 26%, rgba(255,255,255,.5) 0, rgba(255,255,255,0) 34%), ${brandDark}`, color: '#ffffff', fontSize: 13, lineHeight: 1 }}
            >
              +
            </span>
          </span>
        </span>
      </span>
    )
  }

  // Classic: today's design
  return (
    <span className="flex h-[132px] w-full items-center justify-between gap-3 border-b px-[18px] py-[14px]" style={{ background: '#f8fafc', borderColor: '#e2e8f0' }}>
      <span style={{ fontSize: 52, lineHeight: 1, fontWeight: 900, letterSpacing: '-0.04em', color: '#0f172a' }}>Aa</span>
      <span className="flex w-[112px] flex-col gap-[5px] p-1.5" style={{ borderRadius: 16, border: '1px solid #e2e8f0', background: '#ffffff' }}>
        <span className="block" style={{ borderRadius: 10, background: '#f1f5f9' }}><PlantGlyph height={50} /></span>
        <span className="block" style={{ height: 6, width: '78%', borderRadius: 3, background: '#0f172a' }} />
        <span className="flex items-center justify-between">
          <span style={{ fontSize: 10, fontWeight: 900, color: brand }}>৳250</span>
          <span style={{ borderRadius: 8, background: brand, color: '#ffffff', padding: '3px 7px', fontSize: 8, fontWeight: 700 }}>Add</span>
        </span>
      </span>
    </span>
  )
}

export default function StorefrontThemePicker({ value, liveTheme, onChange }: StorefrontThemePickerProps) {
  return (
    <div className="pt-6 border-t border-slate-100 space-y-3">
      <div>
        <div className="flex items-center gap-2">
          <span id="storefront-theme-label" className="block text-xs font-bold text-slate-700 uppercase">Storefront Theme</span>
          <span className="rounded-full bg-brand-50 px-2 py-px text-[10px] font-bold text-brand-700">New</span>
        </div>
        <p className="text-[11px] text-slate-500">
          Changes fonts, greys, corners, the home page hero, collection sections and product cards. The navbar, product page and checkout keep their layout. Works with every colour palette above.
        </p>
      </div>

      <div role="radiogroup" aria-labelledby="storefront-theme-label" className="grid gap-3 pt-1" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))' }}>
        {STOREFRONT_THEMES.map((theme) => {
          const selected = value === theme.id
          const isLive = liveTheme === theme.id
          return (
            <div
              key={theme.id}
              className={`flex flex-col overflow-hidden rounded-lg border-2 transition ${
                selected ? 'border-slate-900 bg-slate-50 shadow-sm ring-2 ring-slate-900/10' : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(theme.id)}
                className="flex flex-col text-left"
              >
                <ThemeSample id={theme.id} />
                <span className="flex flex-col gap-[3px] px-3.5 pt-3">
                  <span className="text-[13px] font-bold text-slate-900">
                    {theme.name}
                    {theme.origin && <span className="font-medium text-slate-500"> · {theme.origin}</span>}
                  </span>
                  <span className="text-[11px] leading-normal text-slate-500">{theme.description}</span>
                </span>
              </button>
              <div className="mt-auto flex min-h-[44px] items-center justify-between gap-2 px-3.5 py-1.5">
                {selected ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-900">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} /> Selected
                  </span>
                ) : <span />}
                {isLive ? (
                  <span className="ml-auto rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">Live on your store</span>
                ) : (
                  <a
                    href={`/?theme=${theme.id}`}
                    target="_blank"
                    rel="noopener"
                    className="ml-auto inline-flex min-h-[32px] items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline"
                  >
                    Preview <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <p className="flex items-start gap-2 text-[11px] leading-normal text-slate-500">
        <Eye className="mt-px h-3.5 w-3.5 flex-none" />
        <span>Preview opens your storefront in that theme for you only, with an Exit button. Customers see a new theme after you press Save Settings.</span>
      </p>
    </div>
  )
}
