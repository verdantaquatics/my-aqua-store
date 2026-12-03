import { createAdminClient } from '@/utils/supabase/server'
import AdminCustomersClient from '@/components/AdminCustomersClient'
import { fetchAllRows } from '@/utils/postgrest'

export const revalidate = 0

export default async function AdminCustomersPage() {
  const supabase = createAdminClient()

  // Fetch registered customers, orders (to aggregate stats and order history), and contact messages.
  // Customers and orders are paged in full (a plain select stops at 1,000 rows); oldest first so the
  // pages are stable, then reversed to keep the newest-first order.
  const [customersRes, ordersRes, messagesRes] = await Promise.all([
    fetchAllRows(() =>
      supabase.from('customers').select('*').order('created_at', { ascending: true }).order('id', { ascending: true })
    ),
    fetchAllRows(() =>
      supabase
        .from('orders')
        .select('id, customer_name, customer_phone, customer_email, total_amount:total_price, status:order_status, created_at, user_id, customer_id')
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
    ),
    supabase.from('contact_messages').select('*').order('created_at', { ascending: false })
  ])

  if (ordersRes.error) {
    console.error('Failed to load orders for customers page:', ordersRes.error)
  }

  return (
    <AdminCustomersClient
      initialCustomers={customersRes.data.reverse()}
      initialOrders={ordersRes.data.reverse()}
      initialMessages={messagesRes.data || []}
    />
  )
}
