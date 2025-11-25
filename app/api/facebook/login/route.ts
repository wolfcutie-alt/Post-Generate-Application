import { NextRequest, NextResponse } from 'next/server'

const facebookAppId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID!

export async function GET(request: NextRequest) {
  try {
    // Generate state for OAuth security (can include redirect info)
    const redirectTo = request.nextUrl.searchParams.get('redirectTo') || '/dashboard'
    const state = Buffer.from(JSON.stringify({ type: 'login', redirectTo })).toString('base64')
    
    // Facebook OAuth URL for user login (basic scopes for authentication)
    const redirectUri = `${request.nextUrl.origin}/api/facebook/login/callback`
    const scope = 'email,public_profile'
    
    const facebookAuthUrl = `https://www.facebook.com/v22.0/dialog/oauth?` +
      `client_id=${facebookAppId}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `scope=${encodeURIComponent(scope)}&` +
      `state=${state}&` +
      `response_type=code`

    return NextResponse.json({ authUrl: facebookAuthUrl })
  } catch (error) {
    console.error('Facebook login auth error:', error)
    return NextResponse.json(
      { error: 'Failed to initiate Facebook authentication' },
      { status: 500 }
    )
  }
}

