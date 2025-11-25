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
      new URL(`/login?error=${encodeURIComponent(error)}`, request.nextUrl.origin)
    )
  }

  if (!code || !state) {
    return NextResponse.redirect(
      new URL('/login?error=missing_parameters', request.nextUrl.origin)
    )
  }

  try {
    // Decode state to get redirect info
    const stateData = JSON.parse(Buffer.from(state, 'base64').toString())
    const { redirectTo } = stateData

    // Exchange code for access token
    const redirectUri = `${request.nextUrl.origin}/api/facebook/login/callback`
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

    const accessToken = tokenData.access_token

    // Fetch user info from Facebook
    const userInfoResponse = await fetch(
      `https://graph.facebook.com/v22.0/me?` +
        `access_token=${accessToken}&` +
        `fields=id,name,email,picture`,
      { method: 'GET' }
    )

    const userInfo = await userInfoResponse.json()

    if (userInfo.error) {
      throw new Error(userInfo.error.message)
    }

    if (!userInfo.email) {
      throw new Error('Email is required but not provided by Facebook')
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    // Use service role key if available (recommended for production)
    // Even without RLS, Admin API operations require service role key
    if (serviceRoleKey) {
      const adminSupabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })

      // Check if user exists
      const { data: usersList } = await adminSupabase.auth.admin.listUsers()
      const existingUser = usersList?.users.find(u => u.email === userInfo.email)

      let userId: string

      if (existingUser) {
        userId = existingUser.id
      } else {
        // Create new user
        const { data: newUser, error: createError } = await adminSupabase.auth.admin.createUser({
          email: userInfo.email,
          email_confirm: true,
          user_metadata: {
            full_name: userInfo.name,
            avatar_url: userInfo.picture?.data?.url,
            provider: 'facebook',
            provider_id: userInfo.id,
          },
        })

        if (createError) {
          throw createError
        }

        userId = newUser.user.id
      }

      // Create session using admin API
      const { data: sessionData, error: sessionError } = await adminSupabase.auth.admin.createSession({
        user_id: userId,
      })

      if (sessionError) {
        // Fallback to magic link
        const { data: linkData, error: linkError } = await adminSupabase.auth.admin.generateLink({
          type: 'magiclink',
          email: userInfo.email,
        })

        if (linkError) {
          throw linkError
        }

        const magicLink = new URL(linkData.properties.action_link)
        const token = magicLink.searchParams.get('token') || magicLink.searchParams.get('token_hash')

        return NextResponse.redirect(
          new URL(`/auth/callback?token=${token}&type=magiclink`, request.nextUrl.origin)
        )
      }

      if (sessionData.session) {
        const response = NextResponse.redirect(new URL(redirectTo, request.nextUrl.origin))
        
        response.cookies.set('sb-access-token', sessionData.session.access_token, {
          httpOnly: false,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 7,
        })
        
        response.cookies.set('sb-refresh-token', sessionData.session.refresh_token, {
          httpOnly: false,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 30,
        })

        return response
      }
    } else {
      // Fallback: Without service role key, we can't easily create users or sessions
      // This is a limitation - Admin API operations require service role key
      throw new Error(
        'SUPABASE_SERVICE_ROLE_KEY is required for Facebook login. ' +
        'Get it from Supabase Dashboard > Settings > API > service_role key. ' +
        'Note: This is needed for Admin API operations, not just RLS.'
      )
    }

    throw new Error('Failed to create session')
  } catch (error: any) {
    console.error('Facebook login callback error:', error)
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent(error.message || 'authentication_failed')}`,
        request.nextUrl.origin
      )
    )
  }
}

