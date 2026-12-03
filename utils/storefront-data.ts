import type { createAdminClient } from '@/utils/supabase/server'
import { fetchAllRows } from '@/utils/postgrest'
import { PUBLIC_PRODUCT_COLUMNS } from '@/utils/product-columns'

// Storefront "load everything" queries, paged so stores past 1,000 products or
// order items get complete lists and sales tallies (a plain select stops at 1,000).

type AdminDb = ReturnType<typeof createAdminClient>

/**
 * Every visible product, newest first. Fetched oldest first (created_at, id) so the
 * pages don't shift when a product is added meanwhile, then reversed.
 */
export async function fetchVisibleProducts(
  supabase: AdminDb,
  { columns = PUBLIC_PRODUCT_COLUMNS, featuredOnly = false }: { columns?: string; featuredOnly?: boolean } = {}
): Promise<any[]> {
  const { data, error } = await fetchAllRows<any>(() => {
    let query = supabase.from('products').select(columns).eq('is_hidden', false)
    if (featuredOnly) query = query.eq('is_featured', true)
    return query.order('created_at', { ascending: true }).order('id', { ascending: true }) as any
  })
  if (error) console.error('Failed to load products:', error)
  return data.reverse()
}

export interface SoldItem {
  product_id: string | null
  quantity: number | null
  orders: { created_at: string; order_status: string | null } | null
}

/**
 * Every item of every non-cancelled order (optionally only orders placed since a date),
 * for the Best Seller and Trending tallies.
 */
export async function fetchSoldItems(supabase: AdminDb, since?: string): Promise<SoldItem[]> {
  const { data, error } = await fetchAllRows<SoldItem>(() => {
    let query = supabase
      .from('order_items')
      .select('product_id, quantity, orders!inner(created_at, order_status)')
      .neq('orders.order_status', 'Cancelled')
    if (since) query = query.gte('orders.created_at', since)
    return query.order('created_at', { ascending: true }).order('id', { ascending: true }) as any
  })
  if (error) console.error('Failed to load sold items:', error)
  return data
}

/** Units sold per product id (optionally only orders placed since a date) */
export function tallySales(items: SoldItem[], since?: string): Record<string, number> {
  const sinceTime = since ? new Date(since).getTime() : null
  const sales: Record<string, number> = {}
  for (const item of items) {
    const pid = item.product_id
    if (!pid) continue
    if (sinceTime !== null) {
      const placed = item.orders?.created_at ? new Date(item.orders.created_at).getTime() : NaN
      if (!(placed >= sinceTime)) continue
    }
    sales[pid] = (sales[pid] || 0) + Number(item.quantity || 1)
  }
  return sales
}
