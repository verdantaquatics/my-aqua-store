'use client'

import React, { createContext } from 'react'
import type { StorefrontThemeId } from '@/utils/storefront-themes'

// The dashboard and printable invoices always use Classic (see app/stradmn/layout.tsx).
// Kept apart from StoreContext so a page that only needs this wrapper (the invoice)
// doesn't pull the store context and its database client into its own bundle.
export const ThemeOverrideContext = createContext<StorefrontThemeId | null>(null)

export function ClassicThemeScope({ children }: { children: React.ReactNode }) {
  return (
    <ThemeOverrideContext.Provider value="classic">
      {/* display: contents adds no box; it only carries the Classic CSS variables */}
      <div data-theme="classic" className="contents text-slate-900">
        {children}
      </div>
    </ThemeOverrideContext.Provider>
  )
}
