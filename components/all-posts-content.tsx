"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, XCircle, Clock, Loader2, ArrowLeft, Filter } from "lucide-react"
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

export function AllPostsContent() {
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>("all")

  useEffect(() => {
    let isMounted = true

    const fetchPosts = async () => {
      setIsLoadingPosts(true)
      try {
        const { data: { session } } = await supabase.auth.getSession()

        if (!session) {
          if (!isMounted) return
          setPosts([])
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

        const { posts: fetchedPosts } = await response.json()

        if (!isMounted) return
        setPosts(fetchedPosts || [])
      } catch (error: any) {
        console.error('Error fetching posts:', error)
        if (isMounted) {
          setPosts([])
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

  const filteredPosts = filterStatus === "all" 
    ? posts 
    : posts.filter(post => post.status === filterStatus)

  const statusCounts = {
    all: posts.length,
    published: posts.filter(p => p.status === "published").length,
    failed: posts.filter(p => p.status === "failed").length,
    pending: posts.filter(p => p.status === "pending").length,
    scheduled: posts.filter(p => p.status === "scheduled").length,
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            All Posts
          </h1>
          <p className="text-muted-foreground mt-2">View and manage all your social media posts</p>
        </div>
      </div>

      <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-sm font-medium text-blue-900 dark:text-blue-100">Filter by Status</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={filterStatus === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus("all")}
              className={filterStatus === "all" ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700" : ""}
            >
              All ({statusCounts.all})
            </Button>
            <Button
              variant={filterStatus === "published" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus("published")}
              className={filterStatus === "published" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
            >
              Published ({statusCounts.published})
            </Button>
            <Button
              variant={filterStatus === "pending" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus("pending")}
              className={filterStatus === "pending" ? "bg-yellow-600 hover:bg-yellow-700" : ""}
            >
              Pending ({statusCounts.pending})
            </Button>
            <Button
              variant={filterStatus === "failed" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus("failed")}
              className={filterStatus === "failed" ? "bg-red-600 hover:bg-red-700" : ""}
            >
              Failed ({statusCounts.failed})
            </Button>
            <Button
              variant={filterStatus === "scheduled" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterStatus("scheduled")}
              className={filterStatus === "scheduled" ? "bg-blue-600 hover:bg-blue-700" : ""}
            >
              Scheduled ({statusCounts.scheduled})
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoadingPosts ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : filteredPosts.length === 0 ? (
        <Card className="border-dashed border-2 border-muted-foreground/25 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-sm text-muted-foreground">
              {filterStatus === "all" 
                ? "No posts yet. Create your first post to get started!" 
                : `No ${filterStatus} posts found.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post) => (
            <Card 
              key={post.id} 
              className="hover:shadow-lg transition-all duration-200 border-2 hover:border-blue-300 dark:hover:border-blue-700 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800"
            >
              <CardContent className="p-5">
                <div className="space-y-3">
                  <p className="text-sm text-foreground line-clamp-3 min-h-[60px]">{post.content}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="px-2 py-1 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 font-medium">
                      {post.platform}
                    </span>
                    <span>•</span>
                    <span>{post.date}</span>
                    {post.scheduledAt && post.status === "scheduled" && (
                      <>
                        <span>•</span>
                        <span className="text-blue-600 dark:text-blue-400 font-medium">
                          Scheduled: {post.scheduledAt}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="pt-2">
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
                      <Badge 
                        variant="secondary" 
                        className="bg-gradient-to-r from-red-500 to-rose-500 text-white border-0 shadow-sm"
                      >
                        <XCircle className="w-3 h-3 mr-1" />
                        Failed
                      </Badge>
                    )}
                    {post.status === "scheduled" && (
                      <Badge 
                        variant="secondary" 
                        className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white border-0 shadow-sm"
                      >
                        <Clock className="w-3 h-3 mr-1" />
                        Scheduled
                      </Badge>
                    )}
                    {post.status === "pending" && (
                      <Badge 
                        variant="secondary" 
                        className="bg-gradient-to-r from-yellow-500 to-amber-500 text-white border-0 shadow-sm"
                      >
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
  )
}
