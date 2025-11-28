import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const authHeader = request.headers.get("authorization")
    const accessToken = authHeader?.replace("Bearer ", "") || cookieStore.get("sb-access-token")?.value

    if (!accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const supabaseAuthClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    })

    const {
      data: { user },
      error: userError,
    } = await supabaseAuthClient.auth.getUser(accessToken)

    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { pageId, message } = await request.json()

    if (!pageId || typeof pageId !== "string") {
      return NextResponse.json({ error: "A Facebook page is required" }, { status: 400 })
    }

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return NextResponse.json({ error: "Message cannot be empty" }, { status: 400 })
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

    const { data: account, error: accountError } = await supabaseDataClient
      .from("accounts")
      .select("page_id,page_name,page_access_token")
      .eq("user_id", user.id)
      .eq("platform", "facebook")
      .eq("page_id", pageId)
      .single()

    if (accountError || !account) {
      return NextResponse.json({ error: "Facebook page not found" }, { status: 404 })
    }

    if (!account.page_access_token) {
      return NextResponse.json({ error: "Page access token not available" }, { status: 400 })
    }

    // First, insert the post into the database
    const { data: post, error: postInsertError } = await supabaseDataClient
      .from("posts")
      .insert({
        user_id: user.id,
        content: message.trim(),
        status: "pending",
      })
      .select()
      .single()

    if (postInsertError || !post) {
      console.error("Error inserting post:", postInsertError)
      return NextResponse.json(
        { error: "Failed to save post to database" },
        { status: 500 },
      )
    }

    const formData = new URLSearchParams()
    formData.append("message", message.trim())
    formData.append("access_token", account.page_access_token)

    const facebookResponse = await fetch(`https://graph.facebook.com/v22.0/${account.page_id}/feed`, {
      method: "POST",
      body: formData,
    })

    const facebookResult = await facebookResponse.json()

    // Log the result and update post status
    if (!facebookResponse.ok || facebookResult.error) {
      console.error("Facebook publish error:", facebookResult.error)
      
      // Update post status to failed
      await supabaseDataClient
        .from("posts")
        .update({ status: "failed" })
        .eq("id", post.id)

      // Insert post log with error
      await supabaseDataClient
        .from("post_logs")
        .insert({
          post_id: post.id,
          platform: "facebook",
          status: "failed",
          response: facebookResult.error || { error: "Unknown error" },
        })

      return NextResponse.json(
        { error: facebookResult.error?.message || "Failed to publish to Facebook" },
        { status: facebookResponse.status || 500 },
      )
    }

    // Update post status to published
    await supabaseDataClient
      .from("posts")
      .update({ status: "published" })
      .eq("id", post.id)

    // Insert post log with success
    await supabaseDataClient
      .from("post_logs")
      .insert({
        post_id: post.id,
        platform: "facebook",
        status: "published",
        response: { facebook_post_id: facebookResult.id, page_id: account.page_id, page_name: account.page_name },
      })

    return NextResponse.json({
      success: true,
      postId: facebookResult.id,
      pageName: account.page_name,
      dbPostId: post.id,
    })
  } catch (error: any) {
    console.error("Facebook posting error:", error)
    return NextResponse.json({ error: error.message || "Failed to publish post" }, { status: 500 })
  }
}


