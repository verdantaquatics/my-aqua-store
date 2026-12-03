// Low-stock level, safe to import from client components (no server code here).

/** Stock at or below this level counts as "low stock" (0 = only sold-out items are flagged) */
export const DEFAULT_LOW_STOCK_THRESHOLD = 5

export function normalizeLowStockThreshold(value: unknown): number {
  const n = Math.floor(Number(value))
  if (value === null || value === undefined || value === '' || !Number.isFinite(n)) return DEFAULT_LOW_STOCK_THRESHOLD
  return Math.min(1000, Math.max(0, n))
}

/** In stock, but at or below the low-stock level */
export function isLowStock(stock: unknown, threshold: number): boolean {
  const n = Number(stock) || 0
  return n > 0 && n <= threshold
}

export function isOutOfStock(stock: unknown): boolean {
  return (Number(stock) || 0) <= 0
}
