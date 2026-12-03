'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AdminSidebar from '@/components/AdminSidebar'
import {
  AlertTriangle, ChevronLeft, ChevronRight, Download, Info, Loader2, Plus, Trash2, Wallet
} from 'lucide-react'
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  buildProfitAndLoss,
  collectedAmount,
  dueAmount,
  expenseCategoryLabel,
  expensePaymentLabel,
  isCancelledOrder,
  itemUnitCost,
  monthLabel,
  monthRange,
  shiftMonth,
  shortDateLabel,
  toCsv,
  type CsvCell,
  type Expense,
  type ExpenseCategoryId,
  type ExpensePaymentMethodId
} from '@/utils/accounting'
import { formatOrderNumber } from '@/utils/order-number'

export interface AccountsOrder {
  id: string
  created_at: string
  customer_name: string | null
  customer_phone: string | null
  order_status: string | null
  payment_status: string | null
  payment_method: string | null
  total_price: number | string | null
  delivery_charge: number | string | null
  discount_amount: number | string | null
  payment_details: { advance_paid?: number | string | null }
  order_items: {
    quantity: number | string | null
    price: number | string | null
    buying_price?: number | string | null
    products: { name: string | null; buying_price?: number | string | null }
  }[]
}

interface AdminAccountsClientProps {
  month: string
  currentMonth: string
  orders: AccountsOrder[]
  initialExpenses: Expense[]
  expensesMissing: boolean
  defaultExpenseDate: string
}

/** Whole taka for display; the CSV keeps exact amounts */
function taka(value: number): string {
  const rounded = Math.round(value)
  return `${rounded < 0 ? '−' : ''}৳${Math.abs(rounded).toLocaleString('en-US')}`
}

function percentOf(part: number, whole: number, digits = 0): string {
  if (!whole) return '0%'
  const factor = 10 ** digits
  return `${Math.round((part / whole) * 100 * factor) / factor}%`
}

/** "2026-11-30 14:05" in Bangladesh time */
function bdDateTime(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 6 * 60 * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

function downloadCsv(filename: string, rows: CsvCell[][]) {
  const blob = new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const round2 = (n: number) => Math.round(n * 100) / 100

export default function AdminAccountsClient({
  month,
  currentMonth,
  orders,
  initialExpenses,
  expensesMissing,
  defaultExpenseDate
}: AdminAccountsClientProps) {
  const router = useRouter()
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses)

  // Add-expense form
  const [spentOn, setSpentOn] = useState(defaultExpenseDate)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<ExpenseCategoryId>('courier')
  const [paidBy, setPaidBy] = useState<ExpensePaymentMethodId>('cash')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const pnl = useMemo(() => buildProfitAndLoss(orders, expenses), [orders, expenses])
  const range = monthRange(month)
  const firstDay = `${month}-01`
  const lastDay = `${month}-${String(range.days).padStart(2, '0')}`
  const label = monthLabel(month)
  const isCurrentMonth = month === currentMonth
  const sortedExpenses = useMemo(
    () => [...expenses].sort((a, b) => a.spent_on.localeCompare(b.spent_on) || String(a.created_at || '').localeCompare(String(b.created_at || ''))),
    [expenses]
  )
  const largestCategory = pnl.expensesByCategory[0]

  const goToMonth = (key: string) => {
    if (!/^\d{4}-\d{2}$/.test(key) || key > currentMonth) return
    router.push(`/stradmn/accounts?month=${key}`)
  }

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) {
      setFormError('Please enter an amount above ৳0.')
      return
    }
    if (spentOn < firstDay || spentOn > lastDay) {
      setFormError(`Please pick a date in ${label}.`)
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/admin/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spent_on: spentOn, amount: value, category, paid_by: paidBy, note })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.data) throw new Error(json.error || 'Failed to add the expense.')
      setExpenses((prev) => [...prev, json.data])
      setAmount('')
      setNote('')
    } catch (err: any) {
      setFormError(err.message || 'Failed to add the expense.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteExpense = async (expense: Expense) => {
    if (!confirm(`Delete this expense of ${taka(Number(expense.amount))} (${expenseCategoryLabel(expense.category)})?`)) return
    setDeletingId(expense.id)
    try {
      const res = await fetch('/api/admin/expenses', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: expense.id })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Failed to delete the expense.')
      setExpenses((prev) => prev.filter((x) => x.id !== expense.id))
    } catch (err: any) {
      alert(err.message || 'Failed to delete the expense.')
    } finally {
      setDeletingId(null)
    }
  }

  const downloadOrdersCsv = () => {
    const header: CsvCell[] = [
      'Order', 'Date (Bangladesh time)', 'Customer', 'Phone', 'Order status', 'Payment status', 'Payment method',
      'Product sales', 'Discount', 'Delivery charge', 'Total billed', 'Collected', 'Still to collect',
      'Cost of products', 'Gross profit', 'Counted in profit & loss'
    ]
    const rows: CsvCell[][] = orders.map((o) => {
      const productSales = o.order_items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0)
      const cost = o.order_items.reduce((sum, item) => sum + (itemUnitCost(item) ?? 0) * Number(item.quantity || 0), 0)
      const total = Number(o.total_price || 0)
      const cancelled = isCancelledOrder(o)
      return [
        formatOrderNumber(o.id),
        bdDateTime(o.created_at),
        o.customer_name || '',
        o.customer_phone || '',
        o.order_status || 'Pending',
        o.payment_status || 'Pending',
        o.payment_method || '',
        round2(productSales),
        round2(Number(o.discount_amount || 0)),
        round2(Number(o.delivery_charge || 0)),
        round2(total),
        round2(collectedAmount(o)),
        round2(dueAmount(o)),
        round2(cost),
        round2(total - cost),
        cancelled ? 'No (cancelled)' : 'Yes'
      ]
    })
    downloadCsv(`orders-${month}.csv`, [header, ...rows])
  }

  const downloadExpensesCsv = () => {
    const header: CsvCell[] = ['Date', 'Category', 'Note', 'Paid by', 'Amount']
    const rows: CsvCell[][] = sortedExpenses.map((x) => [
      x.spent_on,
      expenseCategoryLabel(x.category),
      x.note || '',
      expensePaymentLabel(x.paid_by),
      round2(Number(x.amount))
    ])
    downloadCsv(`expenses-${month}.csv`, [header, ...rows])
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-100 text-slate-800">
      <AdminSidebar />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex min-h-14 sm:min-h-16 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 sm:px-6 py-2 shadow-sm">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Wallet className="h-4 w-4 sm:h-5 sm:w-5 text-brand-600 flex-shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-bold text-slate-950 truncate">Accounts</h1>
              <p className="text-[10px] sm:text-[11px] text-slate-500 leading-tight">Shop owner and admin only</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Month picker */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => goToMonth(shiftMonth(month, -1))}
                className="p-1.5 sm:p-2 text-slate-500 hover:text-slate-900"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="month"
                value={month}
                max={currentMonth}
                onChange={(e) => goToMonth(e.target.value)}
                aria-label="Month"
                className="w-[9.5rem] border-x border-slate-200 px-2 py-1.5 text-xs font-bold text-slate-900 outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={() => goToMonth(shiftMonth(month, 1))}
                disabled={isCurrentMonth}
                className="p-1.5 sm:p-2 text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:hover:text-slate-500"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={downloadOrdersCsv}
              disabled={orders.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Orders CSV
            </button>
            <button
              type="button"
              onClick={downloadExpensesCsv}
              disabled={expenses.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Expenses CSV
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-6">
          {expensesMissing && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 sm:p-4 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 flex-shrink-0 text-amber-600 mt-0.5" />
              <p>
                <strong>Expenses need a one-time database update.</strong> Run <code className="font-mono">supabase_migrate_v10_themes_accounts.sql</code> in
                the Supabase SQL editor, then reload this page. Sales and costs below already work without it.
              </p>
            </div>
          )}

          {/* Key figures */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-2">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">Total billed</span>
              <p className="text-xl sm:text-2xl font-black text-slate-950 font-mono">{taka(pnl.totalBilled)}</p>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                <span>{pnl.orderCount} orders</span>
                {pnl.cancelledCount > 0 && <span>{pnl.cancelledCount} cancelled, not counted</span>}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-2">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">Cost of products sold</span>
              <p className="text-xl sm:text-2xl font-black text-slate-950 font-mono">{taka(pnl.costOfGoods)}</p>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                <span>Cost price when sold</span>
                <span>{percentOf(pnl.costOfGoods, pnl.totalBilled)} of billed</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-2">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">Expenses</span>
              <p className="text-xl sm:text-2xl font-black text-slate-950 font-mono">{taka(pnl.expensesTotal)}</p>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                <span>{pnl.expenseCount} {pnl.expenseCount === 1 ? 'entry' : 'entries'}</span>
                {largestCategory && <span>Largest: {expenseCategoryLabel(largestCategory.id)}</span>}
              </div>
            </div>

            <div className={`rounded-2xl p-4 sm:p-5 border shadow-sm space-y-2 ${pnl.netProfit < 0 ? 'bg-red-50/40 border-red-200' : 'bg-gradient-to-b from-white to-brand-50/40 border-brand-200/80'}`}>
              <span className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider ${pnl.netProfit < 0 ? 'text-red-700' : 'text-brand-800'}`}>
                {pnl.netProfit < 0 ? 'Net loss' : 'Net profit'}
              </span>
              <p className={`text-xl sm:text-2xl font-black font-mono ${pnl.netProfit < 0 ? 'text-red-700' : 'text-brand-700'}`}>{taka(pnl.netProfit)}</p>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                <span>{percentOf(pnl.netProfit, pnl.totalBilled, 1)} of billed</span>
                <span>After costs and expenses</span>
              </div>
            </div>
          </div>

          {pnl.notCollected > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 text-xs text-slate-600 shadow-sm">
              <Info className="h-4 w-4 flex-shrink-0 text-slate-400 mt-0.5" />
              <p>
                <strong className="text-slate-900">{taka(pnl.notCollected)}</strong> of this month&apos;s total is not collected yet (orders still unpaid or out for delivery). It is included in Total billed above.
              </p>
            </div>
          )}

          {pnl.itemsWithoutCost > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 sm:p-4 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 flex-shrink-0 text-amber-600 mt-0.5" />
              <p>
                {pnl.itemsWithoutCost} {pnl.itemsWithoutCost === 1 ? 'item' : 'items'} sold this month {pnl.itemsWithoutCost === 1 ? 'has' : 'have'} no cost price, so {pnl.itemsWithoutCost === 1 ? 'it counts' : 'they count'} as ৳0 cost.
                Add cost prices in <Link href="/stradmn/products" className="font-bold underline">Products</Link>.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 items-start">
            {/* Profit & loss */}
            <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
              <h2 className="text-sm font-bold text-slate-950">Profit &amp; loss</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                1–{range.days} {label}, Bangladesh time (UTC+6)
              </p>

              <dl className="mt-4 text-xs sm:text-sm">
                <PnlRow label="Product sales" value={taka(pnl.productSales)} />
                <PnlRow label="Discounts and coupons" value={taka(-pnl.discounts)} muted />
                <PnlRow label="Delivery charges billed" value={taka(pnl.deliveryBilled)} />
                {pnl.adjustments !== 0 && <PnlRow label="Other adjustments" value={taka(pnl.adjustments)} muted />}
                <PnlRow label="Total billed" value={taka(pnl.totalBilled)} strong divider />
                <PnlRow label="Cost of products sold" value={taka(-pnl.costOfGoods)} muted />
                <PnlRow label="Gross profit" value={taka(pnl.grossProfit)} strong divider />
                <PnlRow label="Expenses" value={taka(-pnl.expensesTotal)} muted />
                {pnl.expensesByCategory.map((c) => (
                  <PnlRow key={c.id} label={expenseCategoryLabel(c.id)} value={taka(c.total)} indent />
                ))}
                <div className="mt-2 flex items-baseline justify-between gap-3 border-t-2 border-slate-900 pt-3">
                  <dt className="font-black text-slate-950">{pnl.netProfit < 0 ? 'Net loss' : 'Net profit'}</dt>
                  <dd className={`font-black font-mono text-base sm:text-lg ${pnl.netProfit < 0 ? 'text-red-700' : 'text-brand-700'}`}>{taka(pnl.netProfit)}</dd>
                </div>
              </dl>

              <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
                Cancelled orders are not counted. Cost of products sold uses the cost price saved on each order item at the time of sale,
                so editing a product&apos;s cost later doesn&apos;t change past months. Items sold before this was set up use the product&apos;s current cost.
              </p>
            </section>

            {/* Add expense */}
            <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
              <h2 className="text-sm font-bold text-slate-950">Add expense</h2>
              <form onSubmit={handleAddExpense} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="expense-date" className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Date</label>
                    <input
                      id="expense-date"
                      type="date"
                      required
                      value={spentOn}
                      min={firstDay}
                      max={lastDay}
                      onChange={(e) => setSpentOn(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="expense-amount" className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Amount</label>
                    <div className="flex items-center rounded-xl border border-slate-200 focus-within:border-brand-500">
                      <span className="pl-3 text-xs font-bold text-slate-400">৳</span>
                      <input
                        id="expense-amount"
                        type="number"
                        inputMode="decimal"
                        min="0.01"
                        step="0.01"
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0"
                        className="w-full rounded-xl px-2 py-2 text-xs font-semibold outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="expense-category" className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Category</label>
                  <select
                    id="expense-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategoryId)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-500"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.en}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <span id="expense-paid-by" className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Paid by</span>
                  <div role="radiogroup" aria-labelledby="expense-paid-by" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200">
                    {EXPENSE_PAYMENT_METHODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        role="radio"
                        aria-checked={paidBy === m.id}
                        onClick={() => setPaidBy(m.id)}
                        className={`rounded-lg py-1.5 text-xs font-bold transition ${paidBy === m.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        {m.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="expense-note" className="block text-[11px] font-bold uppercase text-slate-600 mb-1">Note</label>
                  <input
                    id="expense-note"
                    type="text"
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Pathao fees 1–15 Dec"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-500"
                  />
                </div>

                {formError && <p className="text-xs font-semibold text-red-600">{formError}</p>}

                <button
                  type="submit"
                  disabled={saving || expensesMissing}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  Add expense
                </button>

                <p className="text-[11px] leading-relaxed text-slate-500">
                  Buying stock isn&apos;t an expense here. The cost price of each product sold already counts it, under Cost of products sold.
                </p>
              </form>
            </section>
          </div>

          {/* Expenses list */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/50 px-4 sm:px-6 py-3">
              <h2 className="text-sm font-bold text-slate-950">Expenses · {label}</h2>
              <span className="text-xs font-bold text-slate-500">{expenses.length} {expenses.length === 1 ? 'entry' : 'entries'}</span>
            </div>

            {sortedExpenses.length === 0 ? (
              <p className="p-8 text-center text-xs text-slate-500">
                {expensesMissing ? 'Expenses appear here once the database update has been run.' : `No expenses added for ${label} yet.`}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 sm:px-6 py-2.5 font-bold">Date</th>
                      <th className="px-3 py-2.5 font-bold">Category</th>
                      <th className="px-3 py-2.5 font-bold">Note</th>
                      <th className="px-3 py-2.5 font-bold">Paid by</th>
                      <th className="px-3 py-2.5 font-bold text-right">Amount</th>
                      <th className="px-4 sm:px-6 py-2.5 font-bold text-right"><span className="sr-only">Delete</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedExpenses.map((x) => (
                      <tr key={x.id} className="hover:bg-slate-50/60">
                        <td className="px-4 sm:px-6 py-2.5 whitespace-nowrap font-semibold text-slate-700">{shortDateLabel(x.spent_on)}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-slate-700">{expenseCategoryLabel(x.category)}</td>
                        <td className="px-3 py-2.5 text-slate-600 min-w-[10rem]">{x.note || <span className="text-slate-300">—</span>}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">{expensePaymentLabel(x.paid_by)}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-right font-bold font-mono text-slate-900">{taka(Number(x.amount))}</td>
                        <td className="px-4 sm:px-6 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(x)}
                            disabled={deletingId === x.id}
                            className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                            aria-label={`Delete ${expenseCategoryLabel(x.category)} expense of ${taka(Number(x.amount))}`}
                          >
                            {deletingId === x.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200">
                      <td colSpan={4} className="px-4 sm:px-6 py-3 text-xs font-black text-slate-900">Total</td>
                      <td className="px-3 py-3 text-right font-black font-mono text-slate-900">{taka(pnl.expensesTotal)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}

function PnlRow({
  label,
  value,
  strong = false,
  muted = false,
  indent = false,
  divider = false
}: {
  label: string
  value: string
  strong?: boolean
  muted?: boolean
  indent?: boolean
  divider?: boolean
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-3 py-1.5 ${divider ? 'mt-1 border-t border-slate-200 pt-2.5' : ''} ${indent ? 'pl-4' : ''}`}
    >
      <dt className={`${strong ? 'font-bold text-slate-950' : indent ? 'text-slate-500' : 'text-slate-700'}`}>{label}</dt>
      <dd className={`font-mono ${strong ? 'font-black text-slate-950' : muted ? 'text-slate-600' : indent ? 'text-slate-500' : 'text-slate-800'}`}>{value}</dd>
    </div>
  )
}
