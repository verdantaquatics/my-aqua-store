import { SupabaseClient } from '@supabase/supabase-js'

/** Total stock of a product before and after an inventory update */
export interface StockChange {
  productId: string
  before: number
  after: number
  /** Deductions only: units of the chosen product/variant that were in stock beforehand */
  available?: number
}

/** A deduction that asked for more units than were in stock (stock was floored at 0) */
export interface StockShortage {
  productId: string
  name: string
  requested: number
  available: number
}

// When an order holds stock: see utils/order-stock.ts
import { orderHoldsStock, statusHoldsStock } from '@/utils/order-stock'
export { orderHoldsStock, statusHoldsStock, canEditOrderItems } from '@/utils/order-stock'

export function shortageOf(change: StockChange | null, requested: number, name: string): StockShortage | null {
  if (!change || change.available === undefined || change.available >= requested) return null
  return { productId: change.productId, name, requested, available: change.available }
}

export function describeShortages(shortages: StockShortage[]): string | null {
  if (shortages.length === 0) return null
  const lines = shortages.map((s) => `• ${s.name}: needed ${s.requested}, only ${s.available} in stock`)
  return `Not enough stock for:\n${lines.join('\n')}\nThe stock for these is now 0. If you can't supply them, edit the order to reduce or remove them.`
}

async function loadOrderForStock(db: SupabaseClient, orderId: string) {
  const { data } = await db
    .from('orders')
    .select('id, order_status, payment_status, payment_method, payment_details')
    .eq('id', orderId)
    .maybeSingle()
  return data
}

async function setStockFlag(db: SupabaseClient, orderId: string, paymentDetails: any, value: boolean) {
  await db
    .from('orders')
    .update({ payment_details: { ...(paymentDetails || {}), stock_deducted: value } })
    .eq('id', orderId)
}

/** Take the order's items out of stock, unless it already holds stock */
export async function takeOrderStock(
  db: SupabaseClient,
  orderId: string
): Promise<{ changes: StockChange[]; shortages: StockShortage[] }> {
  const order = await loadOrderForStock(db, orderId)
  if (!order || orderHoldsStock(order)) return { changes: [], shortages: [] }

  const { data: items } = await db
    .from('order_items')
    .select('product_id, quantity, selected_variations, products(name)')
    .eq('order_id', orderId)

  const changes: StockChange[] = []
  const shortages: StockShortage[] = []
  for (const item of items || []) {
    const qty = Number(item.quantity) || 0
    const change = await deductProductStock(db, item.product_id, qty, item.selected_variations)
    if (change) changes.push(change)
    const short = shortageOf(change, qty, (item as any).products?.name || 'Product')
    if (short) shortages.push(short)
  }
  await setStockFlag(db, orderId, order.payment_details, true)
  return { changes, shortages }
}

/** Put the order's items back into stock, if it holds stock */
export async function releaseOrderStock(db: SupabaseClient, orderId: string): Promise<StockChange[]> {
  const order = await loadOrderForStock(db, orderId)
  if (!order || !orderHoldsStock(order)) return []

  const changes = await restoreOrderInventory(db, orderId)
  await setStockFlag(db, orderId, order.payment_details, false)
  return changes
}

/**
 * Bring stock in line with an order moving to `newStatus`. Call it BEFORE saving the
 * new status. Returns `holdsStock` so callers that save payment_details from an older
 * copy of the order can keep the flag.
 */
export async function syncOrderStock(
  db: SupabaseClient,
  orderId: string,
  newStatus: string | null | undefined
): Promise<{ changes: StockChange[]; shortages: StockShortage[]; holdsStock: boolean }> {
  if (newStatus === 'Cancelled') {
    const changes = await releaseOrderStock(db, orderId)
    return { changes, shortages: [], holdsStock: false }
  }
  if (statusHoldsStock(newStatus)) {
    const result = await takeOrderStock(db, orderId)
    return { ...result, holdsStock: true }
  }
  const order = await loadOrderForStock(db, orderId)
  return { changes: [], shortages: [], holdsStock: orderHoldsStock(order) }
}

/** How many times a stock update is retried when another update to the same product gets in first */
const MAX_STOCK_ATTEMPTS = 5

interface StockRow {
  id: string
  stock: number | null
  variations: any
  updated_at?: string | null
}

interface StockResult {
  stock: number
  variations?: any
  /** Deductions only: units of the chosen product/variant in stock beforehand */
  available?: number
}

function isMissingUpdatedAtColumn(error: any): boolean {
  const text = `${error?.code || ''} ${error?.message || ''}`
  return error?.code === '42703' || /updated_at/.test(text)
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Read a product, work out its new stock, and save it only if nobody changed the product in
 * between (compare-and-swap on updated_at, which the trg_products_updated_at trigger bumps on
 * every save). If another update got in first, read again and retry. On a database without
 * the updated_at column it saves without the check, as before.
 */
async function updateProductStock(
  supabase: SupabaseClient,
  productId: string,
  compute: (prod: StockRow) => StockResult,
  action: string
): Promise<StockChange | null> {
  let checkVersion = true

  for (let attempt = 1; attempt <= MAX_STOCK_ATTEMPTS; attempt++) {
    const { data, error } = await supabase
      .from('products')
      .select(checkVersion ? 'id, stock, variations, updated_at' : 'id, stock, variations')
      .eq('id', productId)
      .single()

    if (error && checkVersion && isMissingUpdatedAtColumn(error)) {
      checkVersion = false
      attempt--
      continue
    }
    const prod = data as StockRow | null
    if (error || !prod) {
      console.error(`Failed to fetch product ${productId} for stock ${action}:`, error)
      return null
    }

    const before = Number(prod.stock) || 0
    const next = compute(prod)
    const patch = next.variations !== undefined ? { stock: next.stock, variations: next.variations } : { stock: next.stock }

    let query = supabase.from('products').update(patch).eq('id', productId)
    const version = checkVersion ? prod.updated_at : null
    if (version) query = query.eq('updated_at', version)
    const { data: saved, error: saveError } = await query.select('id')

    if (saveError) {
      console.error(`Failed to save stock ${action} for product ${productId}:`, saveError)
      return null
    }
    if (saved && saved.length > 0) {
      return {
        productId,
        before,
        after: next.stock,
        ...(next.available !== undefined ? { available: next.available } : {})
      }
    }
    // Nothing matched: without a version check the product is gone; with one, another
    // update got in first, so read the new stock and try again
    if (!version) return null
    await pause(15 + Math.floor(Math.random() * 35) * attempt)
  }

  console.error(`Stock ${action} for product ${productId} gave up after ${MAX_STOCK_ATTEMPTS} attempts: the product kept changing`)
  return null
}

function hasVariantOptions(variations: any): boolean {
  return Boolean(
    variations &&
    typeof variations === 'object' &&
    Array.isArray(variations.options) &&
    variations.options.length > 0
  )
}

/**
 * Change the stock of the chosen value in each variation group by `delta`, and return the
 * new variations plus how many units of the chosen variant were in stock before
 */
function adjustVariantStock(
  variations: any,
  selectedVariations: Record<string, string> | null | undefined,
  delta: number
): { variations: any; available: number } {
  const selectedVar = selectedVariations || {}
  let available = Infinity
  const options = variations.options.map((opt: any) => {
    const selectedVal = selectedVar[opt.name] || selectedVar[opt.name?.toLowerCase()]
    if (selectedVal && Array.isArray(opt.values)) {
      return {
        ...opt,
        values: opt.values.map((v: any) => {
          if (v.label === selectedVal && typeof v.stock === 'number') {
            const current = Number(v.stock) || 0
            available = Math.min(available, current)
            return { ...v, stock: Math.max(0, current + delta) }
          }
          return v
        })
      }
    }
    return opt
  })
  return { variations: { ...variations, options }, available }
}

/** Total stock is the sum of the first variation group's values (when it has values) */
function totalFromVariations(variations: any): number | null {
  const primaryOpt = variations.options[0]
  return primaryOpt && Array.isArray(primaryOpt.values)
    ? primaryOpt.values.reduce((sum: number, v: any) => sum + (Number(v.stock) || 0), 0)
    : null
}

/**
 * Increment / restore stock for a single product and its selected variations
 */
export async function restoreProductStock(
  supabase: SupabaseClient,
  productId: string,
  quantity: number,
  selectedVariations?: Record<string, string> | null
): Promise<StockChange | null> {
  if (!productId || quantity <= 0) return null

  return updateProductStock(supabase, productId, (prod) => {
    const current = Number(prod.stock) || 0
    if (hasVariantOptions(prod.variations)) {
      const { variations } = adjustVariantStock(prod.variations, selectedVariations, quantity)
      const total = totalFromVariations(variations)
      return { stock: total ?? current + quantity, variations }
    }
    return { stock: current + quantity }
  }, 'restoration')
}

/**
 * Decrement / deduct stock for a single product and its selected variations
 */
export async function deductProductStock(
  supabase: SupabaseClient,
  productId: string,
  quantity: number,
  selectedVariations?: Record<string, string> | null
): Promise<StockChange | null> {
  if (!productId || quantity <= 0) return null

  return updateProductStock(supabase, productId, (prod) => {
    const current = Number(prod.stock) || 0
    if (hasVariantOptions(prod.variations)) {
      const { variations, available } = adjustVariantStock(prod.variations, selectedVariations, -quantity)
      const total = totalFromVariations(variations)
      return {
        stock: total ?? Math.max(0, current - quantity),
        variations,
        available: available === Infinity ? current : available
      }
    }
    return { stock: Math.max(0, current - quantity), available: current }
  }, 'deduction')
}

/**
 * Restore inventory for all items in an order (e.g. when order is cancelled or deleted)
 */
export async function restoreOrderInventory(supabase: SupabaseClient, orderId: string): Promise<StockChange[]> {
  const { data: items, error } = await supabase
    .from('order_items')
    .select('product_id, quantity, selected_variations')
    .eq('order_id', orderId)

  if (error || !items || items.length === 0) return []

  const changes: StockChange[] = []

  for (const item of items) {
    const change = await restoreProductStock(
      supabase,
      item.product_id,
      Number(item.quantity) || 0,
      item.selected_variations
    )
    if (change) changes.push(change)
  }
  return changes
}

/**
 * Deduct inventory for all items in an order (e.g. when a cancelled order is reactivated)
 */
export async function deductOrderInventory(supabase: SupabaseClient, orderId: string): Promise<StockChange[]> {
  const { data: items, error } = await supabase
    .from('order_items')
    .select('product_id, quantity, selected_variations')
    .eq('order_id', orderId)

  if (error || !items || items.length === 0) return []

  const changes: StockChange[] = []

  for (const item of items) {
    const change = await deductProductStock(
      supabase,
      item.product_id,
      Number(item.quantity) || 0,
      item.selected_variations
    )
    if (change) changes.push(change)
  }
  return changes
}
