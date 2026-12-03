'use client'

import { startTransition, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Eye, X } from 'lucide-react'
import { useStore } from '@/context/StoreContext'
import { useLanguage } from '@/context/LanguageContext'
import { getStorefrontTheme, isStorefrontTheme, normalizeStorefrontTheme } from '@/utils/storefront-themes'

const STORAGE_KEY = 'storefront-theme-preview'

// The dashboard and printable invoices always stay Classic
function isThemeFreePath(pathname: string | null): boolean {
  return Boolean(pathname && (pathname.startsWith('/stradmn') || pathname.startsWith('/invoice')))
}

function readStoredPreview(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStoredPreview(value: string | null) {
  try {
    if (value) window.sessionStorage.setItem(STORAGE_KEY, value)
    else window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Private mode without storage: the preview lasts until the next full page load
  }
}

/**
 * Preview a storefront theme without saving it: open any storefront page with
 * ?theme=minimal (or editorial, bento, aquascape, classic). The choice is kept for
 * this browser tab only (sessionStorage, because the home page rewrites its own URL)
 * until "Exit" is pressed. Customers keep seeing the theme saved in Settings.
 */
export default function ThemePreview() {
  const pathname = usePathname()
  const { settings, previewTheme, setPreviewTheme } = useStore()
  const { isBangla } = useLanguage()
  const savedTheme = normalizeStorefrontTheme(settings.storefront_theme)
  const themeFree = isThemeFreePath(pathname)

  // Pick up ?theme= on load and on each navigation, then restore the tab's preview
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('theme')?.trim().toLowerCase()
    if (requested === 'off' || requested === 'exit') writeStoredPreview(null)
    else if (isStorefrontTheme(requested)) writeStoredPreview(requested)

    const stored = readStoredPreview()
    // A transition keeps the current page on screen until the theme's components
    // (loaded on demand) are ready, then switches everything at once
    startTransition(() => setPreviewTheme(isStorefrontTheme(stored) ? stored : null))
  }, [pathname, setPreviewTheme])

  // The CSS variables follow <html data-theme>; also re-applied after the settings refresh
  useEffect(() => {
    const active = !themeFree && previewTheme ? previewTheme : savedTheme
    if (document.documentElement.dataset.theme !== active) {
      document.documentElement.dataset.theme = active
    }
  }, [previewTheme, savedTheme, themeFree])

  if (!previewTheme || themeFree) return null

  const exitPreview = () => {
    writeStoredPreview(null)
    startTransition(() => setPreviewTheme(null))
  }

  const themeName = getStorefrontTheme(previewTheme).name

  return (
    <div
      role="status"
      className="print:hidden fixed bottom-4 left-4 z-[70] flex items-center gap-1 rounded-full bg-slate-900/95 py-1 pl-3.5 pr-1 text-xs font-bold text-white shadow-lg"
    >
      <Eye className="h-3.5 w-3.5 text-brand-300" aria-hidden="true" />
      <span className="px-1">
        {isBangla ? `প্রিভিউ: ${themeName} থিম` : `Previewing the ${themeName} theme`}
      </span>
      <button
        type="button"
        onClick={exitPreview}
        className="flex min-h-[36px] items-center gap-1 rounded-full bg-white/15 px-3 hover:bg-white/25 transition"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
        {isBangla ? 'বন্ধ করুন' : 'Exit'}
      </button>
    </div>
  )
}
