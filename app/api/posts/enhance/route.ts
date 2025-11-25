import { NextRequest, NextResponse } from "next/server"
import OpenAI from "openai"

const openAiApiKey = process.env.OPENAI_API_KEY

export async function POST(request: NextRequest) {
  if (!openAiApiKey) {
    return NextResponse.json({ error: "Missing OpenAI configuration" }, { status: 500 })
  }

  try {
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

    return NextResponse.json({ enhancedText })
  } catch (error: any) {
    console.error("Enhancement error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to enhance post" },
      { status: error.status || 500 },
    )
  }
}


