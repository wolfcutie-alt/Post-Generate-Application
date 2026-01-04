"use client"

import type React from "react"

import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Upload, Calendar, Send, Facebook, X } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { DateTimePicker } from "@/components/ui/date-time-picker"

const toneOptions = [
  { id: "clarity", label: "Improve clarity", prompt: "Improve clarity and flow without changing the core message." },
  { id: "shorten", label: "Shorten", prompt: "Shorten the post, keep it punchy and under 300 characters." },
  {
    id: "lengthen",
    label: "Lengthen",
    prompt: "Expand on the ideas with more context while staying under 500 characters.",
  },
  {
    id: "professional",
    label: "Professional",
    prompt: "Use a professional, confident voice with polished vocabulary.",
  },
  { id: "casual", label: "Casual", prompt: "Use a relaxed, friendly tone with everyday language." },
  {
    id: "engaging",
    label: "More engaging",
    prompt: "Make it engaging with energetic language and a clear call to action.",
  },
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
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [scheduledDateTime, setScheduledDateTime] = useState<Date | null>(null)
  const [isScheduling, setIsScheduling] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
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
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        toast.error("You must be logged in to enhance posts")
        setIsEnhancing(false)
        return
      }

      const response = await fetch("/api/posts/enhance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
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

      // Replace the original text with the enhanced text
      setOriginalText(data.enhancedText)
      setEnhancedText("")
      toast.success("AI enhanced your post copy.")
    } catch (error: any) {
      console.error("Enhancement request failed:", error)
      toast.error(error.message || "Unable to enhance post right now.")
    } finally {
      setIsEnhancing(false)
    }
  }

  const handleImageSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file")
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image size must be less than 10MB")
      return
    }

    setSelectedImage(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleImageSelect(file)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleImageSelect(file)
    }
  }

  const handleRemoveImage = () => {
    setSelectedImage(null)
    setImagePreview(null)
  }

  const handlePublish = async (isScheduled: boolean = false) => {
    const message = originalText.trim()

    if (!message) {
      toast.error("Write or enhance a post before publishing.")
      return
    }

    if (!selectedPageId) {
      toast.error("Select a Facebook page.")
      return
    }

    if (isScheduled && !scheduledDateTime) {
      toast.error("Please select a date and time to schedule the post.")
      return
    }

    if (isScheduled && scheduledDateTime && scheduledDateTime <= new Date()) {
      toast.error("Scheduled time must be in the future.")
      return
    }

    if (isScheduled) {
      setIsScheduling(true)
    } else {
      setIsPublishing(true)
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        toast.error("Please log in to publish.")
        router.push("/login")
        return
      }

      const formData = new FormData()
      formData.append("pageId", selectedPageId)
      formData.append("message", message)
      if (selectedImage) {
        formData.append("image", selectedImage)
      }
      if (isScheduled && scheduledDateTime) {
        formData.append("scheduledAt", scheduledDateTime.toISOString())
      }

      const response = await fetch("/api/facebook/post", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to publish")
      }

      if (isScheduled) {
        toast.success(`Post scheduled for ${scheduledDateTime?.toLocaleString()}`)
      } else {
        toast.success(`Published to ${data.pageName || "Facebook"}`)
      }
      
      // Clear the form after successful publish/schedule
      setOriginalText("")
      setSelectedImage(null)
      setImagePreview(null)
      setEnhancedText("")
      setSelectedTone(null)
      setScheduledDateTime(null)
    } catch (error: any) {
      console.error("Publish error:", error)
      toast.error(error.message || "Failed to publish to Facebook.")
    } finally {
      setIsPublishing(false)
      setIsScheduling(false)
    }
  }

  const charCount = originalText.length
  const maxChars = 500
  const previewPage = pages.find((page) => page.id === selectedPageId)
  const previewContent = originalText || "Your post content will appear here..."
  const canPublish = Boolean(selectedPageId && originalText)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
          Create a New Post
        </h1>
        <p className="text-muted-foreground mt-2">Craft your message and enhance it with AI</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20">
            <CardHeader>
              <CardTitle className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Write Your Post
              </CardTitle>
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

              <div className="space-y-2">
                <Label>Image (Optional)</Label>
                {imagePreview ? (
                  <div className="relative border-2 border-border rounded-lg overflow-hidden">
                    <img
                      src={imagePreview || "/placeholder.svg"}
                      alt="Preview"
                      className="w-full h-auto max-h-96 object-contain"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={handleRemoveImage}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <div
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 cursor-pointer ${
                      isDragging
                        ? "border-blue-500 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 shadow-md"
                        : "border-blue-300 dark:border-blue-700 hover:bg-gradient-to-br hover:from-blue-50 hover:to-purple-50 dark:hover:from-blue-950/20 dark:hover:to-purple-950/20"
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => {
                      fileInputRef.current?.click()
                    }}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileInputChange}
                    />
                    <Upload className="w-8 h-8 mx-auto text-blue-600 dark:text-blue-400 mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Drag & drop an image or{" "}
                      <span className="text-blue-600 dark:text-blue-400 font-medium">browse</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Max size: 10MB</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50/50 to-pink-50/50 dark:from-purple-950/20 dark:to-pink-950/20">
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center">
                  <Image
                    src="/postpilot-logo.png"
                    alt="PostPilot"
                    width={32}
                    height={32}
                    className="w-full h-full object-contain"
                  />
                </div>
                <CardTitle className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  AI Enhancement
                </CardTitle>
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
                      className={`cursor-pointer px-3 py-1.5 transition-all duration-200 ${
                        selectedTone === tone.id
                          ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md"
                          : "hover:bg-gradient-to-r hover:from-purple-100 hover:to-pink-100 dark:hover:from-purple-900/30 dark:hover:to-pink-900/30 hover:text-foreground"
                      }`}
                      onClick={() => setSelectedTone(tone.id)}
                    >
                      {tone.label}
                    </Badge>
                  ))}
                </div>
              </div>

              <Button
                onClick={handleEnhance}
                disabled={!originalText || isEnhancing}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-md"
                size="lg"
              >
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
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-2 border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50/50 to-emerald-50/50 dark:from-green-950/20 dark:to-emerald-950/20">
            <CardHeader>
              <CardTitle className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                Preview
              </CardTitle>
              <CardDescription>How your post will appear</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border border-border rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-3">
                  {previewPage?.image ? (
                    <img
                      src={previewPage.image || "/placeholder.svg"}
                      alt={previewPage.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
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
                {imagePreview && (
                  <div className="rounded-lg overflow-hidden">
                    <img src={imagePreview || "/placeholder.svg"} alt="Post preview" className="w-full h-auto" />
                  </div>
                )}
                <p className="text-sm whitespace-pre-wrap">{previewContent}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/50 to-cyan-50/50 dark:from-blue-950/20 dark:to-cyan-950/50">
            <CardHeader>
              <CardTitle className="bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                Publish Options
              </CardTitle>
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

              <DateTimePicker
                value={scheduledDateTime || undefined}
                onChange={setScheduledDateTime}
                minDate={new Date()}
                disabled={pages.length === 0 || isLoadingPages}
              />

              <Button
                onClick={() => handlePublish(false)}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-md"
                size="lg"
                disabled={!canPublish || isPublishing || isScheduling || pages.length === 0 || isLoadingPages}
              >
                <Send className="w-4 h-4 mr-2" />
                {isPublishing ? "Publishing..." : "Publish Now"}
              </Button>
              <Button
                onClick={() => handlePublish(true)}
                variant="outline"
                className="w-full bg-transparent border-2 border-blue-300 dark:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                size="lg"
                disabled={!canPublish || isScheduling || isPublishing || pages.length === 0 || isLoadingPages || !scheduledDateTime}
              >
                <Calendar className="w-4 h-4 mr-2" />
                {isScheduling ? "Scheduling..." : "Schedule for Later"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
