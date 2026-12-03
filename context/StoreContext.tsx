'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { PublicStoreSettings } from '@/utils/settings'
import { createClient } from '@/utils/supabase/client'
import { normalizeStorefrontTheme, type StorefrontThemeId } from '@/utils/storefront-themes'

export interface CategoryItem {
  id: string
  parent_id?: string | null
  name: string
  slug: string
  description?: string | null
}

interface StoreContextType {
  settings: PublicStoreSettings
  categories: CategoryItem[]
  isAdmin: boolean
  updateClientSettings: (newSettings: Partial<PublicStoreSettings>) => void
  /** A theme opened with ?theme= (this browser tab only, see components/ThemePreview.tsx) */
  previewTheme: StorefrontThemeId | null
  setPreviewTheme: (theme: StorefrontThemeId | null) => void
}

const StoreContext = createContext<StoreContextType | undefined>(undefined)

const NO_CATEGORIES: CategoryItem[] = []

export function StoreProvider({
  initialSettings,
  initialCategories = NO_CATEGORIES,
  children
}: {
  initialSettings: PublicStoreSettings
  initialCategories?: CategoryItem[]
  children: React.ReactNode
}) {
  const [settings, setSettings] = useState<PublicStoreSettings>(initialSettings)
  const [categories, setCategories] = useState<CategoryItem[]>(initialCategories)
  const [isAdmin, setIsAdmin] = useState(false)
  const [previewTheme, setPreviewTheme] = useState<StorefrontThemeId | null>(null)
  const supabase = createClient()

  // The root layout persists across navigations and router.refresh(), so re-sync
  // when the server sends fresh settings (e.g. after saving in the dashboard)
  useEffect(() => {
    setSettings(initialSettings)
  }, [initialSettings])

  useEffect(() => {
    setCategories(initialCategories)
  }, [initialCategories])

  useEffect(() => {
    // Check if user is logged in as staff/owner/admin for floating pill
    async function checkAdmin(userId?: string) {
      try {
        const uid = userId || (await supabase.auth.getUser()).data.user?.id
        if (!uid) {
          setIsAdmin(false)
          return
        }

        const { data: staff } = await supabase
          .from('staff_members')
          .select('role, status')
          .eq('user_id', uid)
          .maybeSingle()

        if (staff && staff.status !== 'inactive' && ['admin', 'shop_owner', 'staff'].includes(staff.role)) {
          setIsAdmin(true)
        } else {
          setIsAdmin(false)
        }
      } catch {
        setIsAdmin(false)
      }
    }
    checkAdmin()

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user
      if (user) {
        checkAdmin(user.id)
      } else {
        setIsAdmin(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const updateClientSettings = (newSettings: Partial<PublicStoreSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }))
  }

  return (
    <StoreContext.Provider value={{ settings, categories, isAdmin, updateClientSettings, previewTheme, setPreviewTheme }}>
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider')
  }
  return context
}

// The dashboard and printable invoices always use Classic (see app/stradmn/layout.tsx)
const ThemeOverrideContext = createContext<StorefrontThemeId | null>(null)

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

/** The storefront theme to render: a ?theme= preview in this tab, else the one saved in Settings */
export function useStorefrontTheme(): StorefrontThemeId {
  const override = useContext(ThemeOverrideContext)
  const { settings, previewTheme } = useStore()
  return override || previewTheme || normalizeStorefrontTheme(settings.storefront_theme)
}
