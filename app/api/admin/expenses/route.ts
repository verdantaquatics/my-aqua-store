import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/utils/supabase/server'
import { verifyStaffAuth } from '@/utils/auth'
import { isExpenseCategory, isExpensePaymentMethod, parseDateKey } from '@/utils/accounting'

export const dynamic = 'force-dynamic'

const EXPENSE_COLUMNS = 'id, spent_on, category, amount, paid_by, note, created_at'
const MAX_AMOUNT = 100_000_000
const MAX_NOTE_LENGTH = 200

/** The expenses table arrives with supabase_migrate_v10_themes_accounts.sql */
function isMissingTable(error: any): boolean {
  const text = `${error?.code || ''} ${error?.message || ''}`
  return error?.code === '42P01' || error?.code === 'PGRST205' || (/expenses/.test(text) && /does not exist|could not find/i.test(text))
}

const MIGRATION_NEEDED = 'The expenses table is not set up yet. Run supabase_migrate_v10_themes_accounts.sql in Supabase first.'

// POST: add an expense (shop owner and admins only)
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyStaffAuth(['shop_owner', 'admin'])
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const body = await request.json().catch(() => ({}))
    const spentOn = parseDateKey(body.spent_on)
    if (!spentOn) {
      return NextResponse.json({ error: 'Please pick a valid date.' }, { status: 400 })
    }
    if (!isExpenseCategory(body.category)) {
      return NextResponse.json({ error: 'Please pick a category.' }, { status: 400 })
    }
    const amount = Math.round(Number(body.amount) * 100) / 100
    if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
      return NextResponse.json({ error: 'Please enter an amount above ৳0.' }, { status: 400 })
    }
    const paidBy = isExpensePaymentMethod(body.paid_by) ? body.paid_by : 'cash'
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, MAX_NOTE_LENGTH) : ''

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('expenses')
      .insert({
        spent_on: spentOn,
        category: body.category,
        amount,
        paid_by: paidBy,
        note: note || null,
        created_by: auth.user?.email || null
      })
      .select(EXPENSE_COLUMNS)
      .single()

    if (error) {
      if (isMissingTable(error)) return NextResponse.json({ error: MIGRATION_NEEDED }, { status: 503 })
      console.error('Failed to add expense:', error)
      return NextResponse.json({ error: 'Failed to add the expense.' }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('Expense create error:', error)
    return NextResponse.json({ error: 'Failed to add the expense.' }, { status: 500 })
  }
}

// DELETE: remove an expense (shop owner and admins only)
export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyStaffAuth(['shop_owner', 'admin'])
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const body = await request.json().catch(() => ({}))
    const id = typeof body.id === 'string' ? body.id.trim() : ''
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ error: 'Expense ID is required' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id)
      .select('id')

    if (error) {
      if (isMissingTable(error)) return NextResponse.json({ error: MIGRATION_NEEDED }, { status: 503 })
      console.error('Failed to delete expense:', error)
      return NextResponse.json({ error: 'Failed to delete the expense.' }, { status: 500 })
    }
    if (!data || data.length === 0) {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Expense delete error:', error)
    return NextResponse.json({ error: 'Failed to delete the expense.' }, { status: 500 })
  }
}
