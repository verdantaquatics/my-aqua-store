import { createAdminClient } from '@/utils/supabase/server'
import AdminDashboardClient from '@/components/AdminDashboardClient'
import { fetchAllRows } from '@/utils/postgrest'
import { ORDER_ITEM_COLUMNS } from '@/utils/order-columns'

export const revalidate = 0 // Disable cache for live inventory & order queues

export default async function AdminDashboardPage() {
  const supabase = createAdminClient()

  // Every order (not just the first 1,000), oldest first so the pages are stable, then newest first.
  // Item columns are listed so the cost saved on each item never reaches this page, which plain staff can open.
  const { data: orders } = await fetchAllRows(() =>
    supabase
      .from('orders')
      .select(`*, order_items(${ORDER_ITEM_COLUMNS}, products(name))`)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
  )

  return <AdminDashboardClient initialOrders={orders.reverse()} />
}
