"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PenSquare, CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react"
import Link from "next/link"
import { supabase } from "@/lib/supabase"

interface Post {
  id: number
  content: string
  platform: string
  status: string
  date: string
}

export function DashboardContent() {
  const [recentPosts, setRecentPosts] = useState<Post[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)

  useEffect(() => {
    let isMounted = true

    const fetchPosts = async () => {
      setIsLoadingPosts(true)
      try {
        const { data: { session } } = await supabase.auth.getSession()

        if (!session) {
          if (!isMounted) return
          setRecentPosts([])
          return
        }

        const response = await fetch('/api/posts', {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })

        if (!response.ok) {
          throw new Error('Failed to fetch posts')
        }

        const { posts } = await response.json()

        if (!isMounted) return
        setRecentPosts(posts || [])
      } catch (error: any) {
        console.error('Error fetching posts:', error)
        if (isMounted) {
          setRecentPosts([])
        }
      } finally {
        if (isMounted) {
          setIsLoadingPosts(false)
        }
      }
    }

    fetchPosts()

    return () => {
      isMounted = false
    }
  }, [])
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-balance">Welcome back!</h1>
        <p className="text-muted-foreground mt-2">Manage your social media posts with AI-powered enhancements</p>
      </div>

      <Card className="border-dashed border-2 border-muted-foreground/25 bg-muted/20">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <PenSquare className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Ready to create?</h3>
          <p className="text-sm text-muted-foreground mb-4 text-center max-w-sm">
            Start crafting your next social media post with AI-powered enhancement
          </p>
          <Button asChild size="lg">
            <Link href="/dashboard/create">
              <PenSquare className="w-4 h-4 mr-2" />
              Create New Post
            </Link>
          </Button>
        </CardContent>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Recent Posts</h2>
          <Button variant="ghost" size="sm">
            View All
          </Button>
        </div>
        {isLoadingPosts ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : recentPosts.length === 0 ? (
          <Card className="border-dashed border-2 border-muted-foreground/25">
            <CardContent className="flex flex-col items-center justify-center py-8">
              <p className="text-sm text-muted-foreground">No posts yet. Create your first post to get started!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {recentPosts.map((post) => (
            <Card key={post.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground mb-2 line-clamp-2">{post.content}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{post.platform}</span>
                      <span>•</span>
                      <span>{post.date}</span>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    {post.status === "published" && (
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0"
                      >
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Published
                      </Badge>
                    )}
                    {post.status === "failed" && (
                      <Badge variant="secondary" className="bg-red-500/10 text-red-600 dark:text-red-400 border-0">
                        <XCircle className="w-3 h-3 mr-1" />
                        Failed
                      </Badge>
                    )}
                    {post.status === "scheduled" && (
                      <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-0">
                        <Clock className="w-3 h-3 mr-1" />
                        Scheduled
                      </Badge>
                    )}
                    {post.status === "pending" && (
                      <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-0">
                        <Clock className="w-3 h-3 mr-1" />
                        Pending
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          </div>
        )}
      </div>
    </div>
  )
}
