// Storefront themes: each one changes the storefront's fonts, greys and corners
// (CSS variables in app/globals.css, keyed by <html data-theme>) plus the home page
// hero, collection sections and product cards (components/themes/*).
// No Tailwind class names live here: Tailwind does not scan utils/.

export type StorefrontThemeId = 'classic' | 'minimal' | 'editorial' | 'bento' | 'aquascape'

export interface StorefrontTheme {
  id: StorefrontThemeId
  name: string
  /** Where the look comes from, shown next to the name in Settings */
  origin: string
  description: string
}

export const STOREFRONT_THEMES: StorefrontTheme[] = [
  {
    id: 'classic',
    name: 'Classic',
    origin: '',
    description: "Today's design: bold type, rounded cards, slate greys."
  },
  {
    id: 'minimal',
    name: 'Minimal',
    origin: 'modelled on Dawn',
    description: 'Clean and calm: lots of white space, light type, quiet cards.'
  },
  {
    id: 'editorial',
    name: 'Editorial',
    origin: 'modelled on Prestige',
    description: 'Magazine feel: serif headings, sharp corners, big photos.'
  },
  {
    id: 'bento',
    name: 'Bento',
    origin: '2026 bento-grid trend',
    description: 'Playful: white tiles on a soft grey canvas, bold type, round buttons.'
  },
  {
    id: 'aquascape',
    name: 'Aquascape',
    origin: 'made for aquarium shops',
    description: 'A planted tank you scroll through: water, sand, glass-jar cards, Bangla-ready headings.'
  }
]

export const DEFAULT_STOREFRONT_THEME: StorefrontThemeId = 'classic'

const THEME_IDS = new Set<string>(STOREFRONT_THEMES.map((theme) => theme.id))

export function isStorefrontTheme(value: unknown): value is StorefrontThemeId {
  return typeof value === 'string' && THEME_IDS.has(value)
}

/** Any stored or requested value → a known theme id (unknown values fall back to Classic) */
export function normalizeStorefrontTheme(value: unknown): StorefrontThemeId {
  const id = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return isStorefrontTheme(id) ? id : DEFAULT_STOREFRONT_THEME
}

export function getStorefrontTheme(value: unknown): StorefrontTheme {
  const id = normalizeStorefrontTheme(value)
  return STOREFRONT_THEMES.find((theme) => theme.id === id) || STOREFRONT_THEMES[0]
}
