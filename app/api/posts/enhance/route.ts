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
      .select('count')
      .eq('user_id', user.id)
      .single()

    let currentCount = 0
    if (enhancementError && enhancementError.code !== 'PGRST116') {
      console.error('Error checking enhancement count:', enhancementError)
    } else if (enhancementData) {
      currentCount = enhancementData.count || 0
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
      .select('count')
      .eq('user_id', user.id)
      .single()

    let currentCount = 0
    if (enhancementError && enhancementError.code !== 'PGRST116') {
      console.error('Error checking enhancement count:', enhancementError)
    } else if (enhancementData) {
      currentCount = enhancementData.count || 0
    }

    // Check if user has exceeded the limit
    if (currentCount >= 3) {
      return NextResponse.json(
        { error: 'You have reached the maximum limit of 3 enhancements' },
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
    if (enhancementData) {
      // Update existing record
      await supabase
        .from('user_enhancements')
        .update({ count: newCount, updated_at: new Date().toISOString() })
        .eq('user_id', user.id)
    } else {
      // Create new record
      await supabase
        .from('user_enhancements')
        .insert({ user_id: user.id, count: newCount, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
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


