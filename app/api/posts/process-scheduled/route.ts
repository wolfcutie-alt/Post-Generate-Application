import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function POST(request: NextRequest) {
  try {
    // Check if this is a Vercel cron job (Vercel sends this header automatically)
    const vercelCronHeader = request.headers.get("x-vercel-cron")
    
    // If not from Vercel, check for manual authorization
    if (!vercelCronHeader) {
      const authHeader = request.headers.get("authorization")
      const cronSecret = process.env.CRON_SECRET

      if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    }

    const supabaseDataClient =
      serviceRoleKey != null && serviceRoleKey.length > 0
        ? createClient(supabaseUrl, serviceRoleKey, {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
            },
          })
        : createClient(supabaseUrl, supabaseAnonKey)

    const now = new Date().toISOString()

    // Fetch all scheduled posts that are due
    const { data: scheduledPosts, error: fetchError } = await supabaseDataClient
      .from("posts")
      .select("id, user_id, content, scheduled_at, media_url")
      .eq("status", "scheduled")
      .lte("scheduled_at", now)
      .limit(50) // Process up to 50 posts at a time

    if (fetchError) {
      console.error("Error fetching scheduled posts:", fetchError)
      return NextResponse.json({ error: "Failed to fetch scheduled posts" }, { status: 500 })
    }

    if (!scheduledPosts || scheduledPosts.length === 0) {
      return NextResponse.json({ message: "No scheduled posts to process", processed: 0 })
    }

    const results = {
      processed: 0,
      published: 0,
      failed: 0,
      errors: [] as string[],
    }

    // Process each scheduled post
    for (const post of scheduledPosts) {
      try {
        // Get the user's Facebook account/page info
        const { data: accounts, error: accountError } = await supabaseDataClient
          .from("accounts")
          .select("page_id, page_name, page_access_token")
          .eq("user_id", post.user_id)
          .eq("platform", "facebook")
          .limit(1)

        if (accountError || !accounts || accounts.length === 0) {
          throw new Error("No Facebook account found for user")
        }

        const account = accounts[0]

        if (!account.page_access_token) {
          throw new Error("Page access token not available")
        }

        // Publish to Facebook
        let facebookResponse: Response
        let facebookResult: any

        if (post.media_url) {
          // Fetch image from media_url and upload to Facebook
          const imageResponse = await fetch(post.media_url)
          if (!imageResponse.ok) {
            throw new Error("Failed to fetch image from storage")
          }

          const imageBlob = await imageResponse.blob()
          const photoFormData = new FormData()
          photoFormData.append("message", post.content)
          photoFormData.append("access_token", account.page_access_token)
          photoFormData.append("source", imageBlob, "image.jpg")

          facebookResponse = await fetch(`https://graph.facebook.com/v22.0/${account.page_id}/photos`, {
            method: "POST",
            body: photoFormData,
          })
        } else {
          // Post text-only to feed
          const formData = new URLSearchParams()
          formData.append("message", post.content)
          formData.append("access_token", account.page_access_token)

          facebookResponse = await fetch(`https://graph.facebook.com/v22.0/${account.page_id}/feed`, {
            method: "POST",
            body: formData,
          })
        }

        facebookResult = await facebookResponse.json()

        if (!facebookResponse.ok || facebookResult.error) {
          throw new Error(facebookResult.error?.message || "Failed to publish to Facebook")
        }

        // Update post status to published
        await supabaseDataClient
          .from("posts")
          .update({ status: "published" })
          .eq("id", post.id)

        // Insert post log with success
        await supabaseDataClient.from("post_logs").insert({
          post_id: post.id,
          platform: "facebook",
          status: "published",
          response: {
            facebook_post_id: facebookResult.id,
            page_id: account.page_id,
            page_name: account.page_name,
          },
        })

        results.published++
      } catch (error: any) {
        console.error(`Error processing scheduled post ${post.id}:`, error)

        // Update post status to failed
        await supabaseDataClient.from("posts").update({ status: "failed" }).eq("id", post.id)

        // Insert post log with error
        await supabaseDataClient.from("post_logs").insert({
          post_id: post.id,
          platform: "facebook",
          status: "failed",
          response: { error: error.message || "Unknown error" },
        })

        results.failed++
        results.errors.push(`Post ${post.id}: ${error.message || "Unknown error"}`)
      }

      results.processed++
    }

    return NextResponse.json({
      message: "Scheduled posts processed",
      ...results,
    })
  } catch (error: any) {
    console.error("Error processing scheduled posts:", error)
    return NextResponse.json({ error: error.message || "Failed to process scheduled posts" }, { status: 500 })
  }
}

// Also allow GET for manual triggering (with proper auth)
export async function GET(request: NextRequest) {
  try {
    // For GET requests, require authorization
    const authHeader = request.headers.get("authorization")
    const cronSecret = process.env.CRON_SECRET

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    return POST(request)
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to process" }, { status: 500 })
  }
}

