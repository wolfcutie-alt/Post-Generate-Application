import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const facebookAppId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID!
const facebookAppSecret = process.env.FACEBOOK_APP_SECRET!

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  if (error) {
    return NextResponse.redirect(
      new URL(`/dashboard/connect?error=${encodeURIComponent(error)}`, request.nextUrl.origin)
    )
  }

  if (!code || !state) {
    return NextResponse.redirect(
      new URL('/dashboard/connect?error=missing_parameters', request.nextUrl.origin)
    )
  }

  try {
    // Decode state to get userId
    const stateData = JSON.parse(Buffer.from(state, 'base64').toString())
    const { userId } = stateData

    // Exchange code for access token
    const redirectUri = `${request.nextUrl.origin}/api/facebook/callback`
    const tokenResponse = await fetch(
      `https://graph.facebook.com/v22.0/oauth/access_token?` +
        `client_id=${facebookAppId}&` +
        `client_secret=${facebookAppSecret}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `code=${code}`,
      { method: 'GET' }
    )

    const tokenData = await tokenResponse.json()

    if (!tokenData.access_token) {
      throw new Error('Failed to get access token')
    }

    const userAccessToken = tokenData.access_token

    // Get long-lived token (optional but recommended)
    const longLivedTokenResponse = await fetch(
      `https://graph.facebook.com/v22.0/oauth/access_token?` +
        `grant_type=fb_exchange_token&` +
        `client_id=${facebookAppId}&` +
        `client_secret=${facebookAppSecret}&` +
        `fb_exchange_token=${userAccessToken}`,
      { method: 'GET' }
    )

    const longLivedTokenData = await longLivedTokenResponse.json()
    const longLivedToken = longLivedTokenData.access_token || userAccessToken

    // Fetch user's pages
    const pagesResponse = await fetch(
      `https://graph.facebook.com/v22.0/me/accounts?` +
        `access_token=${longLivedToken}&` +
        `fields=id,name,picture,access_token,followers_count`,
      { method: 'GET' }
    )

    const pagesData = await pagesResponse.json()

    if (pagesData.error) {
      throw new Error(pagesData.error.message)
    }

    // Store pages in Supabase
    // Use service role key if available for server-side operations, otherwise use anon key
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey || supabaseAnonKey,
      serviceRoleKey
        ? {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
            },
          }
        : undefined
    )

    if (pagesData.data && pagesData.data.length > 0) {
      // Delete existing Facebook connections for this user
      const { error: deleteError } = await supabase
        .from('accounts')
        .delete()
        .eq('user_id', userId)
        .eq('platform', 'facebook')

      if (deleteError) {
        console.error('Error deleting existing accounts:', deleteError)
        // Continue anyway - might be first time connecting
      }

      // Insert new connections
      const accountsToInsert = pagesData.data.map((page: any) => ({
        user_id: userId,
        platform: 'facebook',
        page_id: page.id,
        page_name: page.name,
        page_access_token: page.access_token,
      }))

      const { error: insertError } = await supabase
        .from('accounts')
        .insert(accountsToInsert)

      if (insertError) {
        console.error('Error inserting accounts:', insertError)
        throw insertError
      }
    }

    return NextResponse.redirect(
      new URL('/dashboard/connect?success=true', request.nextUrl.origin)
    )
  } catch (error: any) {
    console.error('Facebook callback error:', error)
    return NextResponse.redirect(
      new URL(
        `/dashboard/connect?error=${encodeURIComponent(error.message || 'authentication_failed')}`,
        request.nextUrl.origin
      )
    )
  }
}

