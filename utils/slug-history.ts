import type { SupabaseClient } from '@supabase/supabase-js'

type SluggedTable = 'products' | 'categories'

/**
 * Read the current slug before an update, so a rename can be recorded afterwards.
 * Returns null when the row (or the previous_slugs column) is missing.
 */
export async function readSlugState(db: SupabaseClient, table: SluggedTable, id: string) {
  const { data, error } = await db.from(table).select('slug, previous_slugs').eq('id', id).maybeSingle()
  if (error || !data) {
    // previous_slugs only exists after the v9 migration
    const { data: basic } = await db.from(table).select('slug').eq('id', id).maybeSingle()
    return basic ? { slug: basic.slug as string, previous_slugs: null as string[] | null } : null
  }
  return { slug: data.slug as string, previous_slugs: (data.previous_slugs as string[] | null) || [] }
}

/**
 * After a slug change, keep the old slug so its URL can 301 to the new one
 * (search engines and shared links keep working). Never blocks the main save.
 */
export async function rememberPreviousSlug(
  db: SupabaseClient,
  table: SluggedTable,
  id: string,
  before: Awaited<ReturnType<typeof readSlugState>>,
  newSlug: string | undefined
) {
  if (!before || before.previous_slugs === null || !newSlug || before.slug === newSlug) return
  const history = Array.from(new Set([...before.previous_slugs, before.slug])).filter((s) => s && s !== newSlug)
  const { error } = await db.from(table).update({ previous_slugs: history }).eq('id', id)
  if (error) console.error(`Failed to record previous slug for ${table} ${id}:`, error.message)
}
