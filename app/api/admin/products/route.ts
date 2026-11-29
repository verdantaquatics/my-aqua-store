import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/utils/supabase/server'
import { verifyStaffAuth } from '@/utils/auth'
import { revalidateStorefront } from '@/utils/revalidate'
import { sanitizeRichText } from '@/utils/sanitize'
import { readSlugState, rememberPreviousSlug } from '@/utils/slug-history'

export const dynamic = 'force-dynamic'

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

    const payload = await request.json()
    if (payload.description !== undefined) payload.description = sanitizeRichText(payload.description)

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
    return NextResponse.json({ success: true, data })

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

    const { id, ...payload } = await request.json()
    if (payload.description !== undefined) payload.description = sanitizeRichText(payload.description)
    // Managed by the server (slug history) and the database (timestamp)
    delete payload.previous_slugs
    delete payload.updated_at
    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 })
    }

    // Use admin client to bypass RLS policies
    const adminDb = createAdminClient()
    const before = payload.slug !== undefined ? await readSlugState(adminDb, 'products', id) : null
    const { data, error } = await adminDb
      .from('products')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Failed to update product:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    await rememberPreviousSlug(adminDb, 'products', id, before, data?.slug)
    revalidateStorefront()
    return NextResponse.json({ success: true, data })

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
    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
