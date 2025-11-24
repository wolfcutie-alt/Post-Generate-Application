"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Facebook, CheckCircle2, Link2 } from "lucide-react"

export function ConnectFacebookContent() {
  const [isConnected, setIsConnected] = useState(false)
  const [connectedPages, setConnectedPages] = useState<any[]>([])

  const handleConnect = () => {
    // Simulate Facebook connection
    setTimeout(() => {
      setIsConnected(true)
      setConnectedPages([
        {
          id: 1,
          name: "My Business Page",
          followers: "12.5K",
          image: "/business-page.jpg",
        },
        {
          id: 2,
          name: "Tech Reviews",
          followers: "8.2K",
          image: "/tech-page.jpg",
        },
      ])
    }, 1000)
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
            <Button onClick={handleConnect} size="lg">
              <Facebook className="w-4 h-4 mr-2" />
              Connect Facebook Page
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

              <Button variant="outline" className="w-full mt-4 bg-transparent">
                <Link2 className="w-4 h-4 mr-2" />
                Add Another Page
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
