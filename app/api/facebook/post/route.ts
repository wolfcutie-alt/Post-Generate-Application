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

    // Handle both FormData and JSON requests
    const contentType = request.headers.get("content-type") || ""
    let pageId: string
    let message: string
    let imageFile: File | null = null
    let scheduledAt: string | null = null

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData()
      pageId = formData.get("pageId") as string
      message = formData.get("message") as string
      scheduledAt = formData.get("scheduledAt") as string | null
      const image = formData.get("image") as File | null
      if (image && image.size > 0) {
        imageFile = image
      }
    } else {
      const body = await request.json()
      pageId = body.pageId
      message = body.message
      scheduledAt = body.scheduledAt || null
    }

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

    // Check if this is a scheduled post
    const isScheduled = scheduledAt && new Date(scheduledAt) > new Date()
    const scheduledDate = isScheduled ? new Date(scheduledAt) : null

    if (scheduledDate && scheduledDate <= new Date()) {
      return NextResponse.json({ error: "Scheduled time must be in the future" }, { status: 400 })
    }

    // Prepare post data
    const postData: any = {
      user_id: user.id,
      content: message.trim(),
      status: isScheduled ? "scheduled" : "pending",
    }

    if (scheduledDate) {
      postData.scheduled_at = scheduledDate.toISOString()
    }

    // Upload image to Supabase Storage if present (for scheduled posts)
    if (imageFile && isScheduled) {
      try {
        // Upload image to Supabase Storage
        const imageBuffer = await imageFile.arrayBuffer()
        const fileName = `${user.id}/${Date.now()}-${imageFile.name}`
        
        const { data: uploadData, error: uploadError } = await supabaseDataClient.storage
          .from("post-media")
          .upload(fileName, imageBuffer, {
            contentType: imageFile.type,
            upsert: false,
          })

        if (uploadError || !uploadData) {
          console.error("Error uploading image to storage:", uploadError)
          return NextResponse.json(
            { error: "Failed to upload image to storage" },
            { status: 500 },
          )
        }

        // Get public URL for the uploaded image
        const { data: urlData } = supabaseDataClient.storage
          .from("post-media")
          .getPublicUrl(uploadData.path)

        postData.media_url = urlData.publicUrl
      } catch (error: any) {
        console.error("Error processing image upload:", error)
        return NextResponse.json(
          { error: "Failed to process image upload" },
          { status: 500 },
        )
      }
    }

    // First, insert the post into the database
    const { data: post, error: postInsertError } = await supabaseDataClient
      .from("posts")
      .insert(postData)
      .select()
      .single()

    if (postInsertError || !post) {
      console.error("Error inserting post:", postInsertError)
      return NextResponse.json(
        { error: "Failed to save post to database" },
        { status: 500 },
      )
    }

    // If scheduled, return success without publishing
    if (isScheduled) {
      return NextResponse.json({
        success: true,
        scheduled: true,
        scheduledAt: scheduledDate?.toISOString(),
        pageName: account.page_name,
        dbPostId: post.id,
      })
    }

    // Otherwise, publish immediately
    // If there's an image, use the photos endpoint, otherwise use feed endpoint
    let facebookResponse: Response
    let facebookResult: any

    if (imageFile) {
      // Upload photo with message
      const photoFormData = new FormData()
      photoFormData.append("message", message.trim())
      photoFormData.append("access_token", account.page_access_token)
      
      // Convert File to Blob for FormData
      const imageBlob = new Blob([await imageFile.arrayBuffer()], { type: imageFile.type })
      photoFormData.append("source", imageBlob, imageFile.name)

      facebookResponse = await fetch(`https://graph.facebook.com/v22.0/${account.page_id}/photos`, {
        method: "POST",
        body: photoFormData,
      })
    } else {
      // Post text-only to feed
      const formData = new URLSearchParams()
      formData.append("message", message.trim())
      formData.append("access_token", account.page_access_token)

      facebookResponse = await fetch(`https://graph.facebook.com/v22.0/${account.page_id}/feed`, {
        method: "POST",
        body: formData,
      })
    }

    facebookResult = await facebookResponse.json()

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
