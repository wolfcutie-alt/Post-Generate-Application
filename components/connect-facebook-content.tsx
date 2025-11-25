"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Facebook, CheckCircle2, Link2, Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { useRouter, useSearchParams } from "next/navigation"

export function ConnectFacebookContent() {
  const [isConnected, setIsConnected] = useState(false)
  const [connectedPages, setConnectedPages] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isConnecting, setIsConnecting] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()

  const fetchPages = async () => {
    setIsLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        setIsLoading(false)
        return
      }

      const response = await fetch('/api/facebook/pages', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to fetch pages')
      }

      const { pages } = await response.json()

      if (pages && pages.length > 0) {
        setIsConnected(true)
        setConnectedPages(pages)
      } else {
        setIsConnected(false)
        setConnectedPages([])
      }
    } catch (error: any) {
      console.error('Error fetching pages:', error)
      setIsConnected(false)
      setConnectedPages([])
    } finally {
      setIsLoading(false)
    }
  }

  // Check for success/error messages from OAuth callback
  useEffect(() => {
    const success = searchParams.get('success')
    const error = searchParams.get('error')

    if (success === 'true') {
      toast.success("Facebook pages connected successfully!")
      // Clean URL
      router.replace('/dashboard/connect')
      // Refresh pages
      fetchPages()
    } else if (error) {
      toast.error(`Connection failed: ${error}`)
      router.replace('/dashboard/connect')
    }
  }, [searchParams, router])

  // Fetch connected pages on mount
  useEffect(() => {
    fetchPages()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleConnect = async () => {
    setIsConnecting(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        toast.error("Please log in to connect Facebook pages")
        router.push('/login')
        return
      }

      const response = await fetch('/api/facebook/auth', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Failed to initiate Facebook authentication')
      }

      const { authUrl } = await response.json()

      if (authUrl) {
        // Redirect to Facebook OAuth
        window.location.href = authUrl
      } else {
        throw new Error('No authentication URL received')
      }
    } catch (error: any) {
      console.error('Error connecting Facebook:', error)
      toast.error(error.message || 'Failed to connect Facebook')
      setIsConnecting(false)
    }
  }

  const handleAddAnotherPage = () => {
    handleConnect()
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Connected Accounts</h1>
          <p className="text-muted-foreground mt-2">Manage your social media connections</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground mt-4">Loading connected pages...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Connected Accounts</h1>
        <p className="text-muted-foreground mt-2">Manage your social media connections</p>
      </div>

      {!isConnected ? (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mb-4">
              <Facebook className="w-8 h-8 text-blue-500" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Connect Your Facebook Page</h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              Link your Facebook pages to start publishing and managing your posts directly from PostPilot
            </p>
            <Button onClick={handleConnect} size="lg" disabled={isConnecting}>
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Facebook className="w-4 h-4 mr-2" />
                  Connect Facebook Page
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card className="bg-emerald-500/5 border-emerald-500/20">
            <CardContent className="flex items-center gap-3 py-4">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <p className="text-sm font-medium">Facebook account connected successfully!</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your Facebook Pages</CardTitle>
              <CardDescription>Manage the pages you have access to</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {connectedPages.map((page) => (
                <div
                  key={page.id}
                  className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={page.image || "/placeholder.svg"}
                      alt={page.name}
                      className="w-12 h-12 rounded-full bg-muted"
                    />
                    <div>
                      <p className="font-semibold">{page.name}</p>
                      <p className="text-sm text-muted-foreground">{page.followers} followers</p>
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0"
                  >
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Connected
                  </Badge>
                </div>
              ))}

              <Button 
                variant="outline" 
                className="w-full mt-4 bg-transparent"
                onClick={handleAddAnotherPage}
                disabled={isConnecting}
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4 mr-2" />
                    Add Another Page
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
