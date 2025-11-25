import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    
    // Get access token from cookies or authorization header
    const authHeader = request.headers.get('authorization')
    const accessToken = authHeader?.replace('Bearer ', '') || cookieStore.get('sb-access-token')?.value
    
    if (!accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    })

    const { data: { user }, error: userError } = await supabase.auth.getUser(accessToken)

    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch connected Facebook pages from database
    const { data: accounts, error: accountsError } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', user.id)
      .eq('platform', 'facebook')

    if (accountsError) {
      throw accountsError
    }

    // Fetch current page info from Facebook API
    const pagesWithInfo = await Promise.all(
      (accounts || []).map(async (account) => {
        try {
          const pageInfoResponse = await fetch(
            `https://graph.facebook.com/v22.0/${account.page_id}?` +
              `access_token=${account.page_access_token}&` +
              `fields=id,name,picture,followers_count`,
            { method: 'GET' }
          )

          const pageInfo = await pageInfoResponse.json()

          return {
            id: account.page_id,
            name: account.page_name || pageInfo.name,
            followers: pageInfo.followers_count
              ? `${(pageInfo.followers_count / 1000).toFixed(1)}K`
              : '0',
            image: pageInfo.picture?.data?.url || '/placeholder.svg',
            connected_at: account.connected_at,
          }
        } catch (error) {
          console.error(`Error fetching page info for ${account.page_id}:`, error)
          return {
            id: account.page_id,
            name: account.page_name,
            followers: '0',
            image: '/placeholder.svg',
            connected_at: account.connected_at,
          }
        }
      })
    )

    return NextResponse.json({ pages: pagesWithInfo })
  } catch (error: any) {
    console.error('Error fetching Facebook pages:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch Facebook pages' },
      { status: 500 }
    )
  }
}

