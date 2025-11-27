"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Upload, Calendar, Send, Facebook } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

const toneOptions = [
  { id: "clarity", label: "Improve clarity", prompt: "Improve clarity and flow without changing the core message." },
  { id: "shorten", label: "Shorten", prompt: "Shorten the post, keep it punchy and under 300 characters." },
  { id: "lengthen", label: "Lengthen", prompt: "Expand on the ideas with more context while staying under 500 characters." },
  { id: "professional", label: "Professional", prompt: "Use a professional, confident voice with polished vocabulary." },
  { id: "casual", label: "Casual", prompt: "Use a relaxed, friendly tone with everyday language." },
  { id: "engaging", label: "More engaging", prompt: "Make it engaging with energetic language and a clear call to action." },
]

export function CreatePostContent() {
  const [originalText, setOriginalText] = useState("")
  const [enhancedText, setEnhancedText] = useState("")
  const [selectedTone, setSelectedTone] = useState<string | null>(null)
  const [isEnhancing, setIsEnhancing] = useState(false)
  const [pages, setPages] = useState<Array<{ id: string; name: string; image?: string; followers?: string }>>([])
  const [selectedPageId, setSelectedPageId] = useState("")
  const [isLoadingPages, setIsLoadingPages] = useState(true)
  const [isPublishing, setIsPublishing] = useState(false)
  const router = useRouter()

  useEffect(() => {
    let isMounted = true

    const loadPages = async () => {
      setIsLoadingPages(true)
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session) {
          if (!isMounted) return
          setPages([])
          setSelectedPageId("")
          return
        }

        const response = await fetch("/api/facebook/pages", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch Facebook pages")
        }

        if (!isMounted) return

        const fetchedPages = data.pages || []
        setPages(fetchedPages)
        setSelectedPageId((prev) => prev || (fetchedPages[0]?.id ?? ""))
      } catch (error: any) {
        console.error("Error loading Facebook pages:", error)
        if (isMounted) {
          setPages([])
          setSelectedPageId("")
        }
      } finally {
        if (isMounted) {
          setIsLoadingPages(false)
        }
      }
    }

    loadPages()

    return () => {
      isMounted = false
    }
  }, [])

  const handleEnhance = async () => {
    if (!originalText.trim()) {
      toast.error("Write something first so AI can enhance it.")
      return
    }

    setIsEnhancing(true)
    const selectedToneOption = selectedTone ? toneOptions.find((tone) => tone.id === selectedTone) : null
    const toneInstruction = selectedToneOption?.prompt ?? null
    try {
      const response = await fetch("/api/posts/enhance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: originalText,
          tone: toneInstruction,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to enhance post")
      }

      setEnhancedText(data.enhancedText)
      toast.success("AI enhanced your post copy.")
    } catch (error: any) {
      console.error("Enhancement request failed:", error)
      toast.error(error.message || "Unable to enhance post right now.")
    } finally {
      setIsEnhancing(false)
    }
  }

  const handlePublish = async () => {
    const message = (enhancedText || originalText).trim()

    if (!message) {
      toast.error("Write or enhance a post before publishing.")
      return
    }

    if (!selectedPageId) {
      toast.error("Select a Facebook page.")
      return
    }

    setIsPublishing(true)
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        toast.error("Please log in to publish.")
        router.push("/login")
        return
      }

      const response = await fetch("/api/facebook/post", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          pageId: selectedPageId,
          message,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to publish")
      }

      toast.success(`Published to ${data.pageName || "Facebook"}`)
    } catch (error: any) {
      console.error("Publish error:", error)
      toast.error(error.message || "Failed to publish to Facebook.")
    } finally {
      setIsPublishing(false)
    }
  }

  const charCount = originalText.length
  const maxChars = 500
  const previewPage = pages.find((page) => page.id === selectedPageId)
  const previewContent = enhancedText || originalText || "Your post content will appear here..."
  const canPublish = Boolean(selectedPageId && (enhancedText || originalText))

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Create a New Post</h1>
        <p className="text-muted-foreground mt-2">Craft your message and enhance it with AI</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Write Your Post</CardTitle>
              <CardDescription>Start typing your message or upload an image</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="post-content">Post Content</Label>
                  <span className={`text-xs ${charCount > maxChars ? "text-destructive" : "text-muted-foreground"}`}>
                    {charCount}/{maxChars}
                  </span>
                </div>
                <Textarea
                  id="post-content"
                  placeholder="What's on your mind?"
                  value={originalText}
                  onChange={(e) => setOriginalText(e.target.value)}
                  className="min-h-[200px] resize-none"
                  maxLength={maxChars}
                />
              </div>

              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:bg-muted/50 transition-colors cursor-pointer">
                <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  Drag & drop an image or <span className="text-primary font-medium">browse</span>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <CardTitle>AI Enhancement</CardTitle>
              </div>
              <CardDescription>Choose a tone and let AI improve your post</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <Label>Select Tone</Label>
                <div className="flex flex-wrap gap-2">
                  {toneOptions.map((tone) => (
                    <Badge
                      key={tone.id}
                      variant={selectedTone === tone.id ? "default" : "outline"}
                      className="cursor-pointer px-3 py-1.5 hover:bg-primary hover:text-primary-foreground transition-colors"
                      onClick={() => setSelectedTone(tone.id)}
                    >
                      {tone.label}
                    </Badge>
                  ))}
                </div>
              </div>

              <Button onClick={handleEnhance} disabled={!originalText || isEnhancing} className="w-full" size="lg">
                {isEnhancing ? (
                  <>
                    <span className="animate-pulse">Enhancing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Enhance with AI
                  </>
                )}
              </Button>

              {enhancedText && (
                <Tabs defaultValue="original" className="mt-6">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="original">Original Text</TabsTrigger>
                    <TabsTrigger value="enhanced">AI Enhanced</TabsTrigger>
                  </TabsList>
                  <TabsContent value="original" className="mt-4">
                    <div className="rounded-lg bg-muted p-4 text-sm whitespace-pre-wrap">{originalText}</div>
                  </TabsContent>
                  <TabsContent value="enhanced" className="mt-4">
                    <div className="rounded-lg bg-muted p-4 text-sm whitespace-pre-wrap">{enhancedText}</div>
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Preview</CardTitle>
              <CardDescription>How your post will appear</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border border-border rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-3">
                  {previewPage?.image ? (
                    <img src={previewPage.image} alt={previewPage.name} className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                      <Facebook className="w-5 h-5 text-primary-foreground" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-sm">{previewPage?.name || "Your Page"}</p>
                    <p className="text-xs text-muted-foreground">Just now</p>
                  </div>
                </div>
                <p className="text-sm whitespace-pre-wrap">{previewContent}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Publish Options</CardTitle>
              <CardDescription>Select a page and send your post to Facebook</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="page-select">Facebook Page</Label>
                {isLoadingPages ? (
                  <div className="text-sm text-muted-foreground">Loading connected pages...</div>
                ) : pages.length > 0 ? (
                  <select
                    id="page-select"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    value={selectedPageId}
                    onChange={(event) => setSelectedPageId(event.target.value)}
                  >
                    {pages.map((page) => (
                      <option key={page.id} value={page.id}>
                        {page.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
                    No Facebook pages connected yet.{" "}
                    <button
                      type="button"
                      className="text-primary font-medium hover:underline"
                      onClick={() => router.push("/dashboard/connect")}
                    >
                      Connect a page
                    </button>{" "}
                    to publish.
                  </div>
                )}
              </div>

              <Button
                onClick={handlePublish}
                className="w-full"
                size="lg"
                disabled={!canPublish || isPublishing || pages.length === 0 || isLoadingPages}
              >
                <Send className="w-4 h-4 mr-2" />
                {isPublishing ? "Publishing..." : "Publish to Facebook"}
              </Button>
              <Button variant="outline" className="w-full bg-transparent" size="lg" disabled>
                <Calendar className="w-4 h-4 mr-2" />
                Schedule for Later (coming soon)
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
