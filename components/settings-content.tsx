"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { User, Mail, LogOut, Moon, Sun, Loader2, CreditCard, Check, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import Image from "next/image"
import Link from "next/link"

interface Subscription {
  id: string
  status: string
  currentPeriodEnd: number
  cancelAtPeriodEnd: boolean
  priceId: string
}

export function SettingsContent() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [enhancementCount, setEnhancementCount] = useState(0)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    let isMounted = true

    const fetchUserData = async () => {
      setIsLoading(true)
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (!session?.user) {
          if (!isMounted) return
          router.push("/login")
          return
        }

        const user = session.user
        const userEmail = user.email || ""
        const userName = user.user_metadata?.full_name || userEmail.split("@")[0] || ""

        if (!isMounted) return

        setName(userName)
        setEmail(userEmail)

        // Fetch enhancement count
        try {
          const response = await fetch("/api/posts/enhance", {
            method: "GET",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          })

          if (response.ok) {
            const data = await response.json()
            if (!isMounted) return
            setEnhancementCount(data.count || 0)
          }
        } catch (error) {
          // Enhancement count fetch failed, but don't block the UI
          console.error("Error fetching enhancement count:", error)
        }

        // Fetch subscription status
        try {
          const subResponse = await fetch("/api/stripe/subscription", {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          })

          if (subResponse.ok) {
            const subData = await subResponse.json()
            if (!isMounted) return
            setSubscription(subData.subscription)
          }
        } catch (error) {
          // Subscription fetch failed, but don't block the UI
          console.error("Error fetching subscription:", error)
        }
      } catch (error: any) {
        console.error("Error fetching user data:", error)
        toast.error("Failed to load user data")
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchUserData()

    return () => {
      isMounted = false
    }
  }, [router])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.user) {
        toast.error("You must be logged in to save changes")
        return
      }

      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: name,
        },
      })

      if (error) {
        throw error
      }

      toast.success("Profile updated successfully")
    } catch (error: any) {
      console.error("Error updating profile:", error)
      toast.error(error.message || "Failed to update profile")
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      router.push("/")
      router.refresh()
    } catch (error: any) {
      console.error("Error logging out:", error)
      toast.error("Failed to log out")
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
          Settings
        </h1>
        <p className="text-muted-foreground mt-2">Manage your account and preferences</p>
      </div>

      <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20">
        <CardHeader>
          <CardTitle className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Profile Information
          </CardTitle>
          <CardDescription>Update your personal details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-blue-900 dark:text-blue-100">
                Full Name
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600 dark:text-blue-400" />
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10 border-blue-200 dark:border-blue-800 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-blue-900 dark:text-blue-100">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600 dark:text-blue-400" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  disabled
                  className="pl-10 border-blue-200 dark:border-blue-800"
                />
              </div>
              <p className="text-xs text-muted-foreground">Email cannot be changed</p>
            </div>

            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-md"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-2 border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50/50 to-pink-50/50 dark:from-purple-950/20 dark:to-pink-950/20">
        <CardHeader>
          <CardTitle className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            AI Usage
          </CardTitle>
          <CardDescription>Track your AI enhancement credits</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-purple-100/50 to-pink-100/50 dark:from-purple-900/20 dark:to-pink-900/20 border-2 border-purple-200 dark:border-purple-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-white dark:bg-gray-900">
                <Image
                  src="/postpilot-logo.png"
                  alt="PostPilot"
                  width={40}
                  height={40}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <p className="font-semibold">AI Enhancements Used</p>
                <p className="text-sm text-muted-foreground">Total usage</p>
              </div>
            </div>
            <Badge
              variant="secondary"
              className="text-lg px-3 py-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0 shadow-sm"
            >
              {enhancementCount} / 3
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card className="border-2 border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50/50 to-green-50/50 dark:from-emerald-950/20 dark:to-green-950/20">
        <CardHeader>
          <CardTitle className="bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent">
            Subscription
          </CardTitle>
          <CardDescription>Manage your subscription and billing</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-emerald-100/50 to-green-100/50 dark:from-emerald-900/20 dark:to-green-900/20 border-2 border-emerald-200 dark:border-emerald-800">
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="font-semibold">
                  {subscription ? (subscription.status === "active" ? "Active Subscription" : "Inactive Subscription") : "No Active Subscription"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {subscription
                    ? `Renews on ${new Date(subscription.currentPeriodEnd * 1000).toLocaleDateString()}`
                    : "Upgrade to unlock premium features"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {subscription && (
                <Badge
                  variant="secondary"
                  className={
                    subscription.status === "active"
                      ? "bg-gradient-to-r from-emerald-500 to-green-500 text-white border-0"
                      : "bg-gradient-to-r from-yellow-500 to-amber-500 text-white border-0"
                  }
                >
                  {subscription.status === "active" ? (
                    <>
                      <Check className="w-3 h-3 mr-1" />
                      Active
                    </>
                  ) : (
                    <>
                      <X className="w-3 h-3 mr-1" />
                      {subscription.status}
                    </>
                  )}
                </Badge>
              )}
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/billing">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Manage
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20">
        <CardHeader>
          <CardTitle className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Appearance
          </CardTitle>
          <CardDescription>Customize how PostPilot looks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {mounted && theme === "dark" ? (
                <Moon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              ) : (
                <Sun className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
              )}
              <div>
                <p className="font-medium">Theme</p>
                <p className="text-sm text-muted-foreground">
                  {mounted
                    ? theme === "dark"
                      ? "Dark mode"
                      : theme === "light"
                        ? "Light mode"
                        : "System"
                    : "Loading..."}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={mounted && theme === "light" ? "default" : "outline"}
                size="sm"
                onClick={() => setTheme("light")}
                className={
                  mounted && theme === "light"
                    ? "bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
                    : ""
                }
              >
                <Sun className="w-4 h-4 mr-2" />
                Light
              </Button>
              <Button
                variant={mounted && theme === "dark" ? "default" : "outline"}
                size="sm"
                onClick={() => setTheme("dark")}
                className={
                  mounted && theme === "dark"
                    ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                    : ""
                }
              >
                <Moon className="w-4 h-4 mr-2" />
                Dark
              </Button>
              <Button
                variant={mounted && theme === "system" ? "default" : "outline"}
                size="sm"
                onClick={() => setTheme("system")}
                className={
                  mounted && theme === "system"
                    ? "bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800"
                    : ""
                }
              >
                System
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-2 border-red-200 dark:border-red-800 bg-gradient-to-br from-red-50/50 to-rose-50/50 dark:from-red-950/20 dark:to-rose-950/20">
        <CardHeader>
          <CardTitle className="bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">
            Account Actions
          </CardTitle>
          <CardDescription>Sign out of your account</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            onClick={handleLogout}
            className="bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 shadow-md"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
