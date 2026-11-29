/** Product media can be photos or short videos; these helpers keep videos out of <img> tags */
export function isVideoUrl(url?: string | null): boolean {
  return /\.(mp4|webm|mov|ogg)(\?|#|$)/i.test(String(url || ''))
}

/** Photos only, in their original order */
export function photosOnly(media?: string[] | null): string[] {
  return (media || []).filter((u) => u && !isVideoUrl(u))
}

/** First photo of a product (skipping videos), or the fallback */
export function firstPhoto(media?: string[] | null, fallback = ''): string {
  return photosOnly(media)[0] || fallback
}
