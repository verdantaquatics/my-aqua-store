import { createAdminClient } from '@/utils/supabase/server'
import AdminStatsClient from '@/components/AdminStatsClient'
import { fetchAllRows } from '@/utils/postgrest'
import { getStoreSettings } from '@/utils/settings'

export const revalidate = 0

export default async function AdminStatsPage() {
  const supabase = createAdminClient()

  // All orders with items and products (including cost prices for profit), not just the first 1,000.
  // Shop owner and admin only (middleware), so the full item rows, cost included, are fine here.
  const [{ data: orders }, { data: products }, { data: categories }, settings] = await Promise.all([
    fetchAllRows(() =>
      supabase
        .from('orders')
        .select('*, order_items(*, products(id, name, price, buying_price, stock, images))')
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
    ),
    // All products for inventory valuation
    fetchAllRows(() =>
      supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
    ),
    fetchAllRows(() =>
      supabase
        .from('categories')
        .select('*')
        .order('id', { ascending: true })
    ),
    getStoreSettings()
  ])

  return (
    <AdminStatsClient
      initialOrders={orders.reverse()}
      initialProducts={products}
      initialCategories={categories}
      lowStockThreshold={settings.low_stock_threshold}
    />
  )
}
