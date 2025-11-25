import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const token = requestUrl.searchParams.get('token')
  const type = requestUrl.searchParams.get('type')
  const next = requestUrl.searchParams.get('next') || '/dashboard'

  const supabase = createClient(supabaseUrl, supabaseAnonKey)

  // Handle OAuth code exchange (Supabase built-in OAuth)
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // Successful authentication
      return NextResponse.redirect(new URL(next, request.url))
    }
  }

  // Handle magic link token (for Facebook custom OAuth)
  if (token && type === 'magiclink') {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: 'magiclink',
    })

    if (!error && data.session) {
      // Successful authentication
      return NextResponse.redirect(new URL(next, request.url))
    }
  }

  // If there's an error or no valid token/code, redirect to login
  return NextResponse.redirect(new URL('/login?error=authentication_failed', request.url))
}

