'use client'

// Background for the home page's "All Products" section in the Minimal, Editorial,
// Bento and Aquascape themes. Aquascape ends the tank here: the sand bed with a dune
// edge and a gravel band on top, and a strip of dark aquasoil at the bottom.

import React from 'react'
import type { ThemedCardTheme } from '@/components/themes/ThemedProductCard'

const DUNE_PATH = 'M0 30 C 160 6 300 6 440 22 S 700 40 860 20 S 1120 0 1260 16 S 1400 34 1440 28 V40 H0 Z'
const GRAVEL_STYLE: React.CSSProperties = {
  backgroundColor: '#d9cbb1',
  backgroundImage:
    'radial-gradient(circle at 30% 35%, #b39d79 0 2.5px, transparent 3px), radial-gradient(circle at 70% 65%, #eee5d3 0 3px, transparent 3.5px), radial-gradient(circle at 50% 50%, #97815f 0 1.6px, transparent 2px)',
  backgroundSize: '18px 14px, 26px 18px, 12px 10px'
}
const GRAVEL_FADE_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, #d9cbb1, rgba(243,236,224,0))'
}
const AQUASOIL_STYLE: React.CSSProperties = {
  backgroundColor: '#3a2b1f',
  backgroundImage:
    'radial-gradient(circle at 40% 40%, #5a4431 0 2px, transparent 2.5px), radial-gradient(circle at 75% 70%, #241a12 0 2px, transparent 2.5px)',
  backgroundSize: '14px 10px, 20px 12px'
}

export default function ThemedCatalogFrame({ theme, children }: { theme: ThemedCardTheme; children: React.ReactNode }) {
  if (theme === 'aquascape') {
    return (
      <div className="relative flex flex-1 flex-col bg-[#f3ece0]">
        {/* Dune edge drawn over the bottom of the section above */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 40"
          preserveAspectRatio="none"
          className="absolute left-0 top-[-27px] block h-7 w-full sm:top-[-39px] sm:h-10"
        >
          <path d={DUNE_PATH} fill="#d9cbb1" />
        </svg>
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-10 sm:h-[52px]" style={GRAVEL_STYLE} />
        <div aria-hidden="true" className="absolute inset-x-0 top-10 h-8 sm:top-[52px] sm:h-10" style={GRAVEL_FADE_STYLE} />
        <div className="relative flex flex-1 flex-col">{children}</div>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-4" style={AQUASOIL_STYLE} />
      </div>
    )
  }

  return <div className={`flex flex-1 flex-col ${theme === 'bento' ? 'bg-slate-50' : 'bg-white'}`}>{children}</div>
}
