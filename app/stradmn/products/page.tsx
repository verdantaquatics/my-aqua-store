import { createAdminClient } from '@/utils/supabase/server'
import AdminProductsClient from '@/components/AdminProductsClient'
import { verifyStaffAuth } from '@/utils/auth'
import { hasFullAccess } from '@/utils/staff'
import { fetchAllRows } from '@/utils/postgrest'
import { getStoreSettings } from '@/utils/settings'

export const revalidate = 0 // Disable cache for live inventory & product lists

export default async function AdminProductsPage() {
  const supabase = createAdminClient()

  // Cost prices are for the shop owner and admins only
  const auth = await verifyStaffAuth(['shop_owner', 'admin', 'staff'])
  const canSeeCost = auth.authorized && hasFullAccess(auth.role)

  const [{ data: products }, { data: categories }, settings] = await Promise.all([
    // Every product (a plain select stops at 1,000), oldest first so the pages are stable
    fetchAllRows(() =>
      supabase
        .from('products')
        .select('*, categories(name)')
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
    ),
    supabase
      .from('categories')
      .select('*')
      .order('name'),
    getStoreSettings()
  ])

  // Newest first, as before; plain staff never receive the cost column
  const visibleProducts = products.reverse().map((product: any) => {
    if (canSeeCost) return product
    const { buying_price, ...rest } = product
    return rest
  })

  return (
    <AdminProductsClient
      initialProducts={visibleProducts}
      initialCategories={categories || []}
      canSeeCost={canSeeCost}
      lowStockThreshold={settings.low_stock_threshold}
    />
  )
}
