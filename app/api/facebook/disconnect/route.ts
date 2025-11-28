import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function DELETE(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    
    // Get access token from cookies or authorization header
    const authHeader = request.headers.get('authorization')
    const accessToken = authHeader?.replace('Bearer ', '') || cookieStore.get('sb-access-token')?.value
    
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabaseAuthClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    })

    const { data: { user }, error: userError } = await supabaseAuthClient.auth.getUser(accessToken)

    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { pageId } = await request.json()

    if (!pageId || typeof pageId !== 'string') {
      return NextResponse.json({ error: 'Page ID is required' }, { status: 400 })
    }

    const supabaseDataClient =
      serviceRoleKey != null && serviceRoleKey.length > 0
        ? createClient(supabaseUrl, serviceRoleKey, {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
            },
          })
        : supabaseAuthClient

    // Verify the page belongs to the user before deleting
    const { data: account, error: accountError } = await supabaseDataClient
      .from('accounts')
      .select('id, page_id, page_name')
      .eq('user_id', user.id)
      .eq('platform', 'facebook')
      .eq('page_id', pageId)
      .single()

    if (accountError || !account) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 })
    }

    // Delete the account from database (does NOT revoke Facebook access)
    const { error: deleteError } = await supabaseDataClient
      .from('accounts')
      .delete()
      .eq('id', account.id)
      .eq('user_id', user.id)

    if (deleteError) {
      console.error('Error deleting account:', deleteError)
      return NextResponse.json(
        { error: 'Failed to disconnect page' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Page disconnected successfully',
      pageName: account.page_name,
    })
  } catch (error: any) {
    console.error('Error disconnecting Facebook page:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to disconnect page' },
      { status: 500 }
    )
  }
}

