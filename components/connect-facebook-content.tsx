"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Facebook, CheckCircle2, Link2, Loader2, X } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { useRouter, useSearchParams } from "next/navigation"

export function ConnectFacebookContent() {
  const [isConnected, setIsConnected] = useState(false)
  const [connectedPages, setConnectedPages] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isConnecting, setIsConnecting] = useState(false)
  const [disconnectingPageId, setDisconnectingPageId] = useState<string | null>(null)
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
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
      // Show success message
      setShowSuccessMessage(true)
      // Clean URL
      router.replace('/dashboard/connect')
      // Refresh pages
      fetchPages()
      // Hide success message after 5 seconds
      const timer = setTimeout(() => {
        setShowSuccessMessage(false)
      }, 5000)
      return () => clearTimeout(timer)
    } else if (error) {
      toast.error(`Connection failed: ${error}`)
      router.replace('/dashboard/connect')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const handleDisconnect = async (pageId: string, pageName: string) => {
    if (!confirm(`Are you sure you want to disconnect "${pageName}"? This will remove it from PostPilot but won't revoke Facebook access.`)) {
      return
    }

    setDisconnectingPageId(pageId)
    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        toast.error("Please log in to disconnect pages")
        router.push('/login')
        return
      }

      const response = await fetch('/api/facebook/disconnect', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ pageId }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to disconnect page')
      }

      toast.success(`"${pageName}" has been disconnected`)
      // Refresh the pages list
      fetchPages()
    } catch (error: any) {
      console.error('Error disconnecting page:', error)
      toast.error(error.message || 'Failed to disconnect page')
    } finally {
      setDisconnectingPageId(null)
    }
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
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
          Connected Accounts
        </h1>
        <p className="text-muted-foreground mt-2">Manage your social media connections</p>
      </div>

      {!isConnected ? (
        <Card className="border-dashed border-2 border-blue-300 dark:border-blue-700 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-blue-950/30 dark:via-purple-950/30 dark:to-pink-950/30 shadow-lg">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mb-4 shadow-lg">
              <Facebook className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-semibold mb-2 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Connect Your Facebook Page
            </h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              Link your Facebook pages to start publishing and managing your posts directly from PostPilot
            </p>
            <Button 
              onClick={handleConnect} 
              size="lg" 
              disabled={isConnecting}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-md"
            >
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
          {showSuccessMessage && (
            <Card className="bg-gradient-to-r from-emerald-500/10 via-green-500/10 to-teal-500/10 border-2 border-emerald-500/30 dark:border-emerald-500/20 shadow-md animate-in fade-in slide-in-from-top-2 duration-300">
              <CardContent className="flex items-center gap-3 py-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </div>
                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Facebook account connected successfully!</p>
              </CardContent>
            </Card>
          )}

          <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20">
            <CardHeader>
              <CardTitle className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Your Facebook Pages</CardTitle>
              <CardDescription>Manage the pages you have access to</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {connectedPages.map((page) => (
                <div
                  key={page.id}
                  className="flex items-center justify-between p-4 border-2 border-blue-200 dark:border-blue-800 rounded-lg hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-blue-950/20 dark:hover:to-purple-950/20 transition-all duration-200 hover:shadow-md"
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
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="secondary"
                      className="bg-gradient-to-r from-emerald-500 to-green-500 text-white border-0 shadow-sm"
                    >
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Connected
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDisconnect(page.id, page.name)}
                      disabled={disconnectingPageId === page.id}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      {disconnectingPageId === page.id ? (
                        <>
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          Disconnecting...
                        </>
                      ) : (
                        <>
                          <X className="w-3 h-3 mr-1" />
                          Disconnect
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}

              <Button 
                variant="outline" 
                className="w-full mt-4 border-2 border-blue-300 dark:border-blue-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 dark:hover:from-blue-950/20 dark:hover:to-purple-950/20 hover:border-blue-500 dark:hover:border-blue-500"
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
