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
  scheduledAt?: string | null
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
        <h1 className="text-3xl font-bold text-balance bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
          Welcome back!
        </h1>
        <p className="text-muted-foreground mt-2">Manage your social media posts with AI-powered enhancements</p>
      </div>

      <Card className="border-dashed border-2 border-blue-300 dark:border-blue-700 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-blue-950/30 dark:via-purple-950/30 dark:to-pink-950/30 shadow-lg">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mb-4 shadow-lg">
            <PenSquare className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-lg font-semibold mb-2 text-blue-900 dark:text-blue-100">Ready to create?</h3>
          <p className="text-sm text-muted-foreground mb-4 text-center max-w-sm">
            Start crafting your next social media post with AI-powered enhancement
          </p>
          <Button asChild size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-md">
            <Link href="/dashboard/create">
              <PenSquare className="w-4 h-4 mr-2" />
              Create New Post
            </Link>
          </Button>
        </CardContent>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Recent Posts
          </h2>
          <Button variant="ghost" size="sm" asChild className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950">
            <Link href="/dashboard/posts">
              View All
            </Link>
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
            <Card 
              key={post.id} 
              className="hover:shadow-lg transition-all duration-200 border-2 hover:border-blue-300 dark:hover:border-blue-700 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800"
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground mb-2 line-clamp-2">{post.content}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 font-medium">
                        {post.platform}
                      </span>
                      <span>•</span>
                      <span>{post.date}</span>
                      {post.scheduledAt && post.status === "scheduled" && (
                        <>
                          <span>•</span>
                          <span className="text-blue-600 dark:text-blue-400 font-medium">
                            {post.scheduledAt}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    {post.status === "published" && (
                      <Badge
                        variant="secondary"
                        className="bg-gradient-to-r from-emerald-500 to-green-500 text-white border-0 shadow-sm"
                      >
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Published
                      </Badge>
                    )}
                    {post.status === "failed" && (
                      <Badge variant="secondary" className="bg-gradient-to-r from-red-500 to-rose-500 text-white border-0 shadow-sm">
                        <XCircle className="w-3 h-3 mr-1" />
                        Failed
                      </Badge>
                    )}
                    {post.status === "scheduled" && (
                      <Badge variant="secondary" className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white border-0 shadow-sm">
                        <Clock className="w-3 h-3 mr-1" />
                        Scheduled
                      </Badge>
                    )}
                    {post.status === "pending" && (
                      <Badge variant="secondary" className="bg-gradient-to-r from-yellow-500 to-amber-500 text-white border-0 shadow-sm">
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
