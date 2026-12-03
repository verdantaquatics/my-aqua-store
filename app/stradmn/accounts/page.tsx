import { redirect } from 'next/navigation'
import { createAdminClient } from '@/utils/supabase/server'
import { verifyStaffAuth } from '@/utils/auth'
import { fetchAllRows } from '@/utils/postgrest'
import { bdDateKey, bdMonthKey, monthRange, parseMonthKey, type Expense, type MoneyOrder } from '@/utils/accounting'
import AdminAccountsClient, { type AccountsOrder } from '@/components/AdminAccountsClient'

export const revalidate = 0

interface AccountsPageProps {
  searchParams: Promise<{ month?: string }>
}

function isMissingTable(error: any): boolean {
  const text = `${error?.code || ''} ${error?.message || ''}`
  return error?.code === '42P01' || error?.code === 'PGRST205' || (/expenses/.test(text) && /does not exist|could not find/i.test(text))
}

export default async function AdminAccountsPage({ searchParams }: AccountsPageProps) {
  // Shop owner and admins only (the middleware also keeps plain staff out)
  const auth = await verifyStaffAuth(['shop_owner', 'admin'])
  if (!auth.authorized) redirect('/stradmn?notice=access_restricted')

  const { month: monthParam } = await searchParams
  const currentMonth = bdMonthKey()
  const month = parseMonthKey(monthParam) || currentMonth
  const range = monthRange(month)
  const lastDay = `${month}-${String(range.days).padStart(2, '0')}`

  const supabase = createAdminClient()

  const [ordersRes, expensesRes] = await Promise.all([
    // Orders placed this month (Bangladesh time), every page; order_items(*) includes the
    // cost saved on each item after the v10 migration, and products(buying_price) is the fallback
    fetchAllRows<any>(() =>
      supabase
        .from('orders')
        .select('id, created_at, customer_name, customer_phone, order_status, payment_status, payment_method, payment_details, total_price, delivery_charge, discount_amount, order_items(*, products(name, buying_price))')
        .gte('created_at', range.startIso)
        .lt('created_at', range.endIso)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
    ),
    supabase
      .from('expenses')
      .select('id, spent_on, category, amount, paid_by, note, created_at')
      .gte('spent_on', `${month}-01`)
      .lte('spent_on', lastDay)
      .order('spent_on', { ascending: true })
      .order('created_at', { ascending: true })
  ])

  if (ordersRes.error) console.error('Accounts: failed to load orders:', ordersRes.error)
  const expensesMissing = Boolean(expensesRes.error && isMissingTable(expensesRes.error))
  if (expensesRes.error && !expensesMissing) console.error('Accounts: failed to load expenses:', expensesRes.error)

  // Only what the page and the CSV need
  const orders: AccountsOrder[] = ordersRes.data.map((o: any) => ({
    id: o.id,
    created_at: o.created_at,
    customer_name: o.customer_name,
    customer_phone: o.customer_phone,
    order_status: o.order_status,
    payment_status: o.payment_status,
    payment_method: o.payment_method,
    total_price: o.total_price,
    delivery_charge: o.delivery_charge,
    discount_amount: o.discount_amount,
    payment_details: { advance_paid: o.payment_details?.advance_paid },
    order_items: (o.order_items || []).map((item: any) => ({
      quantity: item.quantity,
      price: item.price,
      buying_price: item.buying_price,
      products: { name: item.products?.name || null, buying_price: item.products?.buying_price }
    }))
  } satisfies AccountsOrder & MoneyOrder))

  const today = bdDateKey()
  const defaultExpenseDate = today.startsWith(month) ? today : lastDay

  return (
    <AdminAccountsClient
      month={month}
      currentMonth={currentMonth}
      orders={orders}
      initialExpenses={(expensesRes.data || []) as Expense[]}
      expensesMissing={expensesMissing}
      defaultExpenseDate={defaultExpenseDate}
    />
  )
}
