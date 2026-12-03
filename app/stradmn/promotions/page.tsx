import { createAdminClient } from '@/utils/supabase/server'
import AdminPromotionsClient from '@/components/AdminPromotionsClient'
import { fetchAllRows } from '@/utils/postgrest'

export const revalidate = 0

export default async function AdminPromotionsPage() {
  const supabase = createAdminClient()

  // Fetch promotions, promo codes, products, categories, and customer email count in parallel
  const [promotionsRes, promoCodesRes, productsRes, categoriesRes, customersRes] = await Promise.all([
    supabase.from('promotions').select('*').order('created_at', { ascending: false }),
    supabase.from('promo_codes').select('*').order('created_at', { ascending: false }),
    fetchAllRows(() =>
      supabase.from('products').select('id, name, price, images, is_hidden').order('name', { ascending: true }).order('id', { ascending: true })
    ),
    supabase.from('categories').select('id, name').order('name', { ascending: true }),
    // Every customer with an email (a plain select stops at 1,000)
    fetchAllRows(() =>
      supabase.from('customers').select('id, email, full_name').neq('email', '').order('created_at', { ascending: true }).order('id', { ascending: true })
    )
  ])

  return (
    <AdminPromotionsClient
      initialPromotions={promotionsRes.data || []}
      initialPromoCodes={promoCodesRes.data || []}
      products={productsRes.data || []}
      categories={categoriesRes.data || []}
      customers={customersRes.data || []}
    />
  )
}
