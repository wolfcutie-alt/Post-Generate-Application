import { NextRequest, NextResponse } from "next/server"
import OpenAI from "openai"
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const openAiApiKey = process.env.OPENAI_API_KEY
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const cookieStore = await cookies()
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

    // Get enhancement count
    const { data: enhancementData, error: enhancementError } = await supabase
      .from('user_enhancements')
      .select('count, created_at, updated_at')
      .eq('user_id', user.id)
      .single()

    let currentCount = 0
    if (enhancementError && enhancementError.code !== 'PGRST116') {
      console.error('Error checking enhancement count:', enhancementError)
    } else if (enhancementData) {
      // Check if a week has passed since creation (created_at is the reset reference)
      const now = new Date()
      const createdDate = new Date(enhancementData.created_at)
      const daysSinceCreation = (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)
      
      if (daysSinceCreation >= 7) {
        // Reset count after 1 week - update both count and created_at to restart the timer
        currentCount = 0
        const resetTime = now.toISOString()
        await supabase
          .from('user_enhancements')
          .update({ count: 0, created_at: resetTime, updated_at: resetTime })
          .eq('user_id', user.id)
      } else {
        currentCount = enhancementData.count || 0
      }
    }

    return NextResponse.json({ count: currentCount })
  } catch (error: any) {
    console.error("Error fetching enhancement count:", error)
    return NextResponse.json(
      { error: error.message || "Failed to fetch enhancement count" },
      { status: error.status || 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  if (!openAiApiKey) {
    return NextResponse.json({ error: "Missing OpenAI configuration" }, { status: 500 })
  }

  try {
    // Authenticate user
    const cookieStore = await cookies()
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

    // Check enhancement count
    const { data: enhancementData, error: enhancementError } = await supabase
      .from('user_enhancements')
      .select('count, created_at, updated_at')
      .eq('user_id', user.id)
      .single()

    let currentCount = 0
    if (enhancementError && enhancementError.code !== 'PGRST116') {
      console.error('Error checking enhancement count:', enhancementError)
    } else if (enhancementData) {
      // Check if a week has passed since creation (created_at is the reset reference)
      const now = new Date()
      const createdDate = new Date(enhancementData.created_at)
      const daysSinceCreation = (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)
      
      if (daysSinceCreation >= 7) {
        // Reset count after 1 week - update both count and created_at to restart the timer
        currentCount = 0
        const resetTime = now.toISOString()
        await supabase
          .from('user_enhancements')
          .update({ count: 0, created_at: resetTime, updated_at: resetTime })
          .eq('user_id', user.id)
      } else {
        currentCount = enhancementData.count || 0
      }
    }

    // Check if user has exceeded the limit
    if (currentCount >= 2) {
      return NextResponse.json(
        { error: 'You have reached the maximum limit of 2 enhancements' },
        { status: 403 }
      )
    }

    const { text, tone } = await request.json()

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return NextResponse.json({ error: "Post content is required" }, { status: 400 })
    }

    const openai = new OpenAI({ apiKey: openAiApiKey })
    const tonePrompt = tone ? `Desired tone: ${tone}.` : "Desired tone: Keep the original intent."

    const response = await openai.responses.create({
      model: "gpt-5-nano",
      reasoning: { effort: "medium" },
      input: `You are an expert social media copywriter. Enhance the following Facebook post while keeping it under 500 characters.
${tonePrompt}
Improve clarity, add engaging language and relevant hashtags when appropriate. Return only the improved post copy without any additional commentary.

Original post:
${text.trim()}`,
    })

    const enhancedText =
      (response as any).output_text?.trim() ||
      response.output
        ?.map((outputItem) => {
          if ("content" in outputItem && Array.isArray(outputItem.content)) {
            return outputItem.content
              .map((contentItem) => {
                if ("text" in contentItem) {
                  const textField = (contentItem as { text?: unknown }).text
                  if (typeof textField === "string") {
                    return textField
                  }
                  if (
                    typeof textField === "object" &&
                    textField !== null &&
                    "value" in textField &&
                    typeof (textField as Record<string, unknown>).value === "string"
                  ) {
                    return (textField as { value: string }).value
                  }
                }
                return ""
              })
              .join("")
          }
          return ""
        })
        .join("")
        .trim()

    if (!enhancedText) {
      throw new Error("No content returned from GPT-5-nano")
    }

    // Increment enhancement count after successful enhancement
    const newCount = currentCount + 1
    const now = new Date().toISOString()
    if (enhancementData) {
      // Update existing record - only update count, not updated_at (to preserve reset timer)
      await supabase
        .from('user_enhancements')
        .update({ count: newCount })
        .eq('user_id', user.id)
    } else {
      // Create new record
      await supabase
        .from('user_enhancements')
        .insert({ user_id: user.id, count: newCount, created_at: now, updated_at: now })
    }

    return NextResponse.json({ enhancedText })
  } catch (error: any) {
    console.error("Enhancement error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to enhance post" },
      { status: error.status || 500 },
    )
  }
}
