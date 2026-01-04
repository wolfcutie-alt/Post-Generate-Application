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

    // Fetch posts with their logs to get platform info
    const { data: posts, error: postsError } = await supabase
      .from('posts')
      .select(`
        id,
        content,
        status,
        created_at,
        scheduled_at,
        post_logs (
          platform,
          status,
          created_at
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100)

    // Sort post_logs by created_at descending to get the latest log
    if (posts) {
      posts.forEach((post: any) => {
        if (post.post_logs && Array.isArray(post.post_logs)) {
          post.post_logs.sort((a: any, b: any) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          )
        }
      })
    }

    if (postsError) {
      throw postsError
    }

    // Format posts with platform info
    const formattedPosts = (posts || []).map((post: any) => {
      const latestLog = post.post_logs && post.post_logs.length > 0 
        ? post.post_logs[0] 
        : null
      
      const platform = latestLog?.platform || 'Facebook'
      const status = post.status || 'pending'
      
      // Format date
      const createdAt = new Date(post.created_at)
      const now = new Date()
      const diffMs = now.getTime() - createdAt.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMs / 3600000)
      const diffDays = Math.floor(diffMs / 86400000)
      
      let dateString = ''
      if (diffMins < 1) {
        dateString = 'Just now'
      } else if (diffMins < 60) {
        dateString = `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`
      } else if (diffHours < 24) {
        dateString = `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`
      } else if (diffDays < 7) {
        dateString = `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`
      } else {
        dateString = createdAt.toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric',
          year: createdAt.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
        })
      }

      // Format scheduled date if present
      let scheduledDateString = null
      if (post.scheduled_at) {
        const scheduledDate = new Date(post.scheduled_at)
        scheduledDateString = scheduledDate.toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: scheduledDate.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
          hour: 'numeric',
          minute: '2-digit',
        })
      }

      return {
        id: post.id,
        content: post.content,
        platform: platform.charAt(0).toUpperCase() + platform.slice(1),
        status: status,
        date: dateString,
        scheduledAt: scheduledDateString,
      }
    })

    return NextResponse.json({ posts: formattedPosts })
  } catch (error: any) {
    console.error('Error fetching posts:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch posts' },
      { status: 500 }
    )
  }
}
