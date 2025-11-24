"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Upload, Calendar, Send, Facebook } from "lucide-react"

const toneOptions = [
  { id: "clarity", label: "Improve clarity" },
  { id: "shorten", label: "Shorten" },
  { id: "lengthen", label: "Lengthen" },
  { id: "professional", label: "Professional" },
  { id: "casual", label: "Casual" },
  { id: "engaging", label: "More engaging" },
]

export function CreatePostContent() {
  const [originalText, setOriginalText] = useState("")
  const [enhancedText, setEnhancedText] = useState("")
  const [selectedTone, setSelectedTone] = useState<string | null>(null)
  const [isEnhancing, setIsEnhancing] = useState(false)

  const handleEnhance = () => {
    setIsEnhancing(true)
    // Simulate AI enhancement
    setTimeout(() => {
      setEnhancedText(
        `🚀 Exciting news! We're thrilled to announce our latest product update that's going to revolutionize the way you work.\n\nThis enhancement brings powerful new features that will help you achieve more in less time. Don't miss out on this game-changing update!\n\n#ProductLaunch #Innovation #TechNews`,
      )
      setIsEnhancing(false)
    }, 1500)
  }

  const charCount = originalText.length
  const maxChars = 500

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
                    <div className="rounded-lg bg-muted p-4 text-sm">{originalText}</div>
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
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                    <Facebook className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Your Page</p>
                    <p className="text-xs text-muted-foreground">Just now</p>
                  </div>
                </div>
                <p className="text-sm whitespace-pre-wrap">
                  {enhancedText || originalText || "Your post content will appear here..."}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Publish Options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full" size="lg">
                <Send className="w-4 h-4 mr-2" />
                Publish to Facebook
              </Button>
              <Button variant="outline" className="w-full bg-transparent" size="lg">
                <Calendar className="w-4 h-4 mr-2" />
                Schedule for Later
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
