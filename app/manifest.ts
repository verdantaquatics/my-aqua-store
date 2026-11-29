import type { MetadataRoute } from 'next'
import { getPublicSettings } from '@/utils/settings'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getPublicSettings()
  return {
    name: settings.store_name,
    short_name: settings.store_name,
    description: settings.store_tagline,
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#059669',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }
    ]
  }
}
