import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/utils/supabase/server'
import { verifyStaffAuth } from '@/utils/auth'
import { revalidateStorefront } from '@/utils/revalidate'
import { sanitizeRichText } from '@/utils/sanitize'
import { readSlugState, rememberPreviousSlug } from '@/utils/slug-history'
import { hasFullAccess } from '@/utils/staff'

export const dynamic = 'force-dynamic'

// Cost prices are for the shop owner and admins only: plain staff can't see or change them
function withoutCost<T>(row: T, canSeeCost: boolean): T {
  if (!row || canSeeCost || typeof row !== 'object') return row
  const { buying_price, ...rest } = row as Record<string, any>
  return rest as T
}

// GET: search products by name (dashboard: "Add product" when editing an order)
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyStaffAuth(['shop_owner', 'admin', 'staff'])
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const search = (new URL(request.url).searchParams.get('search') || '').trim().slice(0, 100)
    const adminDb = createAdminClient()
    let query = adminDb
      .from('products')
      .select('id, name, price, stock, variations, images, is_hidden')
      .order('name', { ascending: true })
      .limit(20)

    if (search) {
      query = query.ilike('name', `%${search.replace(/[\\%_]/g, (m) => `\\${m}`)}%`)
    }

    const { data, error } = await query
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    return NextResponse.json({ success: true, data: data || [] })
  } catch (error: any) {
    console.error('Product search error:', error.message)
    return NextResponse.json({ error: 'Failed to search products' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyStaffAuth(['shop_owner', 'admin', 'staff'])
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const canSeeCost = hasFullAccess(auth.role)
    const payload = await request.json()
    if (payload.description !== undefined) payload.description = sanitizeRichText(payload.description)
    delete payload.expected_updated_at
    if (!canSeeCost) delete payload.buying_price

    // Use admin client to bypass RLS policies
    const adminDb = createAdminClient()
    const { data, error } = await adminDb
      .from('products')
      .insert(payload)
      .select()
      .single()

    if (error) {
      console.error('Failed to create product:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    revalidateStorefront()
    return NextResponse.json({ success: true, data: withoutCost(data, canSeeCost) })

  } catch (error: any) {
    console.error('Product Creation Error:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyStaffAuth(['shop_owner', 'admin', 'staff'])
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const { id } = await request.json()
    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 })
    }

    // Use admin client to bypass RLS policies
    const adminDb = createAdminClient()
    const { error } = await adminDb
      .from('products')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Failed to delete product:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    revalidateStorefront()
    return NextResponse.json({ success: true })

  } catch (error: any) {
    console.error('Product Deletion Error:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await verifyStaffAuth(['shop_owner', 'admin', 'staff'])
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const canSeeCost = hasFullAccess(auth.role)
    const { id, expected_updated_at, ...payload } = await request.json()
    if (payload.description !== undefined) payload.description = sanitizeRichText(payload.description)
    // Managed by the server (slug history) and the database (timestamp)
    delete payload.previous_slugs
    delete payload.updated_at
    if (!canSeeCost) delete payload.buying_price
    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 })
    }

    // Use admin client to bypass RLS policies
    const adminDb = createAdminClient()
    const before = payload.slug !== undefined ? await readSlugState(adminDb, 'products', id) : null

    // The form sends the product's updated_at from when it was opened. If the product changed
    // since then (an order took stock, or someone else saved it), nothing is written: saving the
    // form would put the old stock back.
    let query = adminDb.from('products').update(payload).eq('id', id)
    if (typeof expected_updated_at === 'string' && expected_updated_at) {
      query = query.eq('updated_at', expected_updated_at)
    }
    const { data: rows, error } = await query.select()

    if (error) {
      console.error('Failed to update product:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const data = rows?.[0]
    if (!data) {
      if (expected_updated_at) {
        return NextResponse.json(
          {
            error: 'This product changed after you opened it (for example, an order took stock). Nothing was saved. Reload the page and try again.',
            code: 'product_changed'
          },
          { status: 409 }
        )
      }
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    await rememberPreviousSlug(adminDb, 'products', id, before, data?.slug)
    revalidateStorefront()
    return NextResponse.json({ success: true, data: withoutCost(data, canSeeCost) })

  } catch (error: any) {
    console.error('Product Update Error:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await verifyStaffAuth(['shop_owner', 'admin', 'staff'])
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const canSeeCost = hasFullAccess(auth.role)
    const { id, is_hidden, is_featured } = await request.json()
    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 })
    }

    const updatePayload: Record<string, any> = {}
    if (is_hidden !== undefined) updatePayload.is_hidden = Boolean(is_hidden)
    if (is_featured !== undefined) updatePayload.is_featured = Boolean(is_featured)

    const adminDb = createAdminClient()
    const { data, error } = await adminDb
      .from('products')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    revalidateStorefront()
    return NextResponse.json({ success: true, data: withoutCost(data, canSeeCost) })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
