// Helpers for building PostgREST `.or()` filter strings from untrusted input.
// Raw interpolation lets commas/parentheses inject extra filters and lets LIKE
// wildcards (`%`, `_`) in an email match other people's rows.

/** Quote a value so it is treated as a single literal inside an `.or()` filter */
export function orValue(value: string | number): string {
  return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

/** Case-insensitive exact-match value for `column.ilike.<value>` inside an `.or()` filter */
export function ilikeExact(value: string): string {
  return orValue(value.replace(/[\\%_]/g, (m) => `\\${m}`))
}

/** Keep only digits and a leading + for phone numbers */
export function cleanPhoneNumber(phone: string): string {
  return String(phone || '').trim().replace(/[^0-9+]/g, '')
}

interface RangeQuery<T> {
  range(from: number, to: number): PromiseLike<{ data: T[] | null; error: any }>
}

/**
 * Load every row of a query. Supabase answers at most 1,000 rows per request, so a
 * plain select silently stops there and totals come out too low.
 *
 * `buildQuery` must return a NEW query each time (a query can only be awaited once)
 * and should order by unique columns, e.g. .order('created_at').order('id'), so
 * pages don't overlap or skip rows. Each page starts right after the rows received,
 * and only an empty page ends the loop, so a server limit below `pageSize` can't
 * cut the result short.
 */
export async function fetchAllRows<T = any>(
  buildQuery: () => RangeQuery<T>,
  { pageSize = 1000, maxRows = 500_000 }: { pageSize?: number; maxRows?: number } = {}
): Promise<{ data: T[]; error: any }> {
  const rows: T[] = []
  while (rows.length < maxRows) {
    const { data, error } = await buildQuery().range(rows.length, rows.length + pageSize - 1)
    if (error) return { data: rows, error }
    if (!data || data.length === 0) break
    rows.push(...data)
  }
  return { data: rows, error: null }
}

/** All the formats a Bangladeshi mobile number may be stored in (01X…, 8801X…, +8801X…) */
export function phoneVariants(phone: string): string[] {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return []
  const local = digits.startsWith('88') ? digits.slice(2) : digits
  return Array.from(new Set([local, `88${local}`, `+88${local}`]))
}
