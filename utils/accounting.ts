// Money helpers shared by the Dashboard, Analytics and Accounts pages.
// Pure functions only (no database, no React), so they can be checked on their own.

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

export interface MoneyOrderItem {
  quantity?: number | string | null
  price?: number | string | null
  // Cost saved on the item when it was sold (v10). Missing before v10 runs.
  buying_price?: number | string | null
  products?: { buying_price?: number | string | null; name?: string | null } | null
}

export interface MoneyOrder {
  id?: string
  created_at?: string
  total_price?: number | string | null
  delivery_charge?: number | string | null
  discount_amount?: number | string | null
  order_status?: string | null
  payment_status?: string | null
  payment_details?: { advance_paid?: number | string | null } | null
  order_items?: MoneyOrderItem[] | null
}

function num(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export function isCancelledOrder(order: MoneyOrder): boolean {
  return (order.order_status || 'Pending') === 'Cancelled'
}

/**
 * Money already received for an order. This is the rule Analytics has always used
 * for "Collected revenue"; cancelled orders count as nothing.
 */
export function collectedAmount(order: MoneyOrder): number {
  if (isCancelledOrder(order)) return 0
  const total = num(order.total_price)
  if (order.order_status === 'Completed' || order.order_status === 'Delivered') return total
  if (order.payment_status === 'FullyPaid') return total
  const advance = num(order.payment_details?.advance_paid)
  if (advance > 0) return advance
  if (order.payment_status === 'DeliveryChargePrePaid') return num(order.delivery_charge)
  return 0
}

/** What is still to be collected on an order (never negative; nothing for cancelled orders) */
export function dueAmount(order: MoneyOrder): number {
  if (isCancelledOrder(order)) return 0
  return Math.max(0, num(order.total_price) - collectedAmount(order))
}

function costValue(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/**
 * Cost of one unit of an order item: the cost saved on the item when it was sold, or else
 * the product's current cost. A saved cost of 0 usually means no cost had been entered yet,
 * so a current cost above 0 is used instead. Returns null when no cost is known at all.
 */
export function itemUnitCost(item: MoneyOrderItem): number | null {
  const saved = costValue(item.buying_price)
  if (saved !== null && saved > 0) return saved
  const current = costValue(item.products?.buying_price)
  if (current !== null && current > 0) return current
  return saved ?? current
}

/* ------------------------------------------------------------------ */
/* Bangladesh time (UTC+6, no daylight saving)                         */
/* ------------------------------------------------------------------ */

const BD_OFFSET_MS = 6 * 60 * 60 * 1000

const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]
const MONTH_NAMES_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
]
const MONTH_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** The calendar date in Bangladesh for a moment, as YYYY-MM-DD */
export function bdDateKey(value: string | number | Date = new Date()): string {
  const d = new Date(new Date(value).getTime() + BD_OFFSET_MS)
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`
}

/** The month in Bangladesh for a moment, as YYYY-MM */
export function bdMonthKey(value: string | number | Date = new Date()): string {
  return bdDateKey(value).slice(0, 7)
}

/** A valid YYYY-MM between 2000 and 2100, or null */
export function parseMonthKey(value: unknown): string | null {
  const s = String(value ?? '').trim()
  const m = /^(\d{4})-(\d{2})$/.exec(s)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null
  return s
}

/** A valid YYYY-MM-DD calendar date, or null */
export function parseDateKey(value: unknown): string | null {
  const s = String(value ?? '').trim()
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1) return null
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return day <= daysInMonth ? s : null
}

/** Move a YYYY-MM key by a number of months */
export function shiftMonth(key: string, delta: number): string {
  const [year, month] = key.split('-').map(Number)
  const d = new Date(Date.UTC(year, month - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`
}

export interface PeriodRange {
  /** First moment of the period (inclusive), as an ISO string in UTC */
  startIso: string
  /** First moment after the period (exclusive), as an ISO string in UTC */
  endIso: string
}

/** A Bangladesh-time month as a UTC range for database filters */
export function monthRange(key: string): PeriodRange & { days: number } {
  const [year, month] = key.split('-').map(Number)
  const start = Date.UTC(year, month - 1, 1) - BD_OFFSET_MS
  const end = Date.UTC(year, month, 1) - BD_OFFSET_MS
  return {
    startIso: new Date(start).toISOString(),
    endIso: new Date(end).toISOString(),
    days: new Date(Date.UTC(year, month, 0)).getUTCDate()
  }
}

/** A Bangladesh-time day (YYYY-MM-DD) as a UTC range for database filters */
export function dayRange(dateKey: string): PeriodRange {
  const [year, month, day] = dateKey.split('-').map(Number)
  const start = Date.UTC(year, month - 1, day) - BD_OFFSET_MS
  return {
    startIso: new Date(start).toISOString(),
    endIso: new Date(start + 24 * 60 * 60 * 1000).toISOString()
  }
}

/** Yesterday's date in Bangladesh, as YYYY-MM-DD */
export function bdYesterdayKey(now: Date = new Date()): string {
  return bdDateKey(now.getTime() - 24 * 60 * 60 * 1000)
}

/** "November 2026" (or the Bangla month name) */
export function monthLabel(key: string, bangla = false): string {
  const [year, month] = key.split('-').map(Number)
  return `${(bangla ? MONTH_NAMES_BN : MONTH_NAMES_EN)[month - 1]} ${year}`
}

/** "30 Nov" for a YYYY-MM-DD key */
export function shortDateLabel(dateKey: string): string {
  const [, month, day] = dateKey.split('-').map(Number)
  return `${pad2(day)} ${MONTH_SHORT_EN[month - 1]}`
}

/* ------------------------------------------------------------------ */
/* Expenses                                                            */
/* ------------------------------------------------------------------ */

export const EXPENSE_CATEGORIES = [
  { id: 'rent', en: 'Rent', bn: 'ভাড়া' },
  { id: 'salaries', en: 'Salaries', bn: 'বেতন' },
  { id: 'courier', en: 'Courier & delivery', bn: 'কুরিয়ার ও ডেলিভারি' },
  { id: 'ads', en: 'Ads & marketing', bn: 'বিজ্ঞাপন ও মার্কেটিং' },
  { id: 'packaging', en: 'Packaging', bn: 'প্যাকেজিং' },
  { id: 'utilities', en: 'Utilities & internet', bn: 'বিদ্যুৎ ও ইন্টারনেট' },
  { id: 'other', en: 'Other', bn: 'অন্যান্য' }
] as const

export type ExpenseCategoryId = (typeof EXPENSE_CATEGORIES)[number]['id']

export const EXPENSE_PAYMENT_METHODS = [
  { id: 'cash', en: 'Cash', bn: 'নগদ' },
  { id: 'bkash', en: 'bKash', bn: 'বিকাশ' },
  { id: 'bank', en: 'Bank', bn: 'ব্যাংক' }
] as const

export type ExpensePaymentMethodId = (typeof EXPENSE_PAYMENT_METHODS)[number]['id']

export interface Expense {
  id: string
  spent_on: string // YYYY-MM-DD (Bangladesh date)
  category: string
  amount: number | string
  paid_by?: string | null
  note?: string | null
  created_at?: string
}

export function isExpenseCategory(value: unknown): value is ExpenseCategoryId {
  return EXPENSE_CATEGORIES.some((c) => c.id === value)
}

export function isExpensePaymentMethod(value: unknown): value is ExpensePaymentMethodId {
  return EXPENSE_PAYMENT_METHODS.some((m) => m.id === value)
}

export function expenseCategoryLabel(id: string, bangla = false): string {
  const found = EXPENSE_CATEGORIES.find((c) => c.id === id)
  if (!found) return id
  return bangla ? found.bn : found.en
}

export function expensePaymentLabel(id: string | null | undefined, bangla = false): string {
  const found = EXPENSE_PAYMENT_METHODS.find((m) => m.id === id)
  if (!found) return id || ''
  return bangla ? found.bn : found.en
}

/* ------------------------------------------------------------------ */
/* Profit & loss                                                       */
/* ------------------------------------------------------------------ */

export interface ProfitAndLoss {
  orderCount: number
  cancelledCount: number
  productSales: number
  discounts: number
  deliveryBilled: number
  /** Billed totals minus the lines above; non-zero only when an order total was capped at ৳0 */
  adjustments: number
  totalBilled: number
  collected: number
  notCollected: number
  costOfGoods: number
  /** Items sold with no cost price on record, or a cost of 0 (counted at ৳0 cost) */
  itemsWithoutCost: number
  grossProfit: number
  expensesTotal: number
  expenseCount: number
  expensesByCategory: { id: string; total: number }[]
  netProfit: number
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

/** Monthly profit and loss. Cancelled orders are left out of every figure. */
export function buildProfitAndLoss(orders: MoneyOrder[], expenses: Expense[]): ProfitAndLoss {
  let orderCount = 0
  let cancelledCount = 0
  let productSales = 0
  let discounts = 0
  let deliveryBilled = 0
  let totalBilled = 0
  let collected = 0
  let notCollected = 0
  let costOfGoods = 0
  let itemsWithoutCost = 0

  for (const order of orders) {
    if (isCancelledOrder(order)) {
      cancelledCount++
      continue
    }
    orderCount++
    discounts += num(order.discount_amount)
    deliveryBilled += num(order.delivery_charge)
    totalBilled += num(order.total_price)
    collected += collectedAmount(order)
    notCollected += dueAmount(order)

    for (const item of order.order_items || []) {
      const qty = num(item.quantity)
      productSales += num(item.price) * qty
      const unitCost = itemUnitCost(item)
      // No cost price on record (or 0): counted at ৳0 cost and flagged on the page
      if ((unitCost === null || unitCost <= 0) && qty > 0) itemsWithoutCost++
      costOfGoods += (unitCost ?? 0) * qty
    }
  }

  const byCategory = new Map<string, number>()
  let expensesTotal = 0
  for (const expense of expenses) {
    const amount = num(expense.amount)
    expensesTotal += amount
    byCategory.set(expense.category, (byCategory.get(expense.category) || 0) + amount)
  }
  const expensesByCategory = Array.from(byCategory, ([id, total]) => ({ id, total: round2(total) }))
    .sort((a, b) => b.total - a.total)

  const adjustments = totalBilled - (productSales - discounts + deliveryBilled)
  const grossProfit = totalBilled - costOfGoods

  return {
    orderCount,
    cancelledCount,
    productSales: round2(productSales),
    discounts: round2(discounts),
    deliveryBilled: round2(deliveryBilled),
    adjustments: Math.abs(adjustments) < 0.5 ? 0 : round2(adjustments),
    totalBilled: round2(totalBilled),
    collected: round2(collected),
    notCollected: round2(notCollected),
    costOfGoods: round2(costOfGoods),
    itemsWithoutCost,
    grossProfit: round2(grossProfit),
    expensesTotal: round2(expensesTotal),
    expenseCount: expenses.length,
    expensesByCategory,
    netProfit: round2(grossProfit - expensesTotal)
  }
}

/* ------------------------------------------------------------------ */
/* CSV (opens correctly in Excel, Bangla included)                     */
/* ------------------------------------------------------------------ */

export type CsvCell = string | number | null | undefined

function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return ''
  let text: string
  if (typeof value === 'number') {
    text = Number.isFinite(value) ? String(value) : ''
  } else {
    text = String(value)
    // A cell starting with = + - @ (or a tab/return) would run as a formula in Excel
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  }
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** CSV text with a byte-order mark so Excel reads it as UTF-8 */
export function toCsv(rows: CsvCell[][]): string {
  return '﻿' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
