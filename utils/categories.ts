/** Built-in "Featured Products" category: every product flagged featured belongs to it (served at /featured) */
export const FEATURED_CATEGORY_ID = 'c0000000-0000-0000-0000-000000000008'

interface CategoryNode {
  id: string
  parent_id?: string | null
}

/** All descendant category ids (children, grandchildren, …) of a category */
export function getDescendantIds(categoryId: string, categories: CategoryNode[]): string[] {
  const result: string[] = []
  const queue = [categoryId]
  while (queue.length > 0) {
    const current = queue.shift()!
    for (const c of categories) {
      if (c.parent_id === current && !result.includes(c.id) && c.id !== categoryId) {
        result.push(c.id)
        queue.push(c.id)
      }
    }
  }
  return result
}

/** All ancestor category ids (parent, grandparent, …) of a category */
export function getAncestorIds(categoryId: string, categories: CategoryNode[]): string[] {
  const result: string[] = []
  let current = categories.find((c) => c.id === categoryId)
  while (current?.parent_id && !result.includes(current.parent_id)) {
    result.push(current.parent_id)
    current = categories.find((c) => c.id === current!.parent_id)
  }
  return result
}

/**
 * Storefront URL of a category. The built-in Featured category lives at /featured
 * (its /category/… address redirects there), so links go straight to it.
 */
export function categoryHref(
  category: { id?: string | null; slug: string },
  settings?: { show_featured?: boolean } | null
): string {
  const featuredPageOn = settings?.show_featured !== false
  return category.id === FEATURED_CATEGORY_ID && featuredPageOn ? '/featured' : `/category/${category.slug}`
}
