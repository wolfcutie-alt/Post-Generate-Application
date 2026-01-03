"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, CreditCard, Check, X, ExternalLink } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"

// Example pricing plans - replace with your actual Stripe Price IDs
const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "month",
    features: [
      "3 AI enhancements per month",
      "Basic post creation",
      "Facebook integration",
    ],
    priceId: null,
    popular: false,
  },
  {
    name: "Pro",
    price: "$29",
    period: "month",
    features: [
      "Unlimited AI enhancements",
      "Advanced post creation",
      "All social media platforms",
      "Priority support",
      "Analytics dashboard",
    ],
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ID_PRO || "price_pro",
    popular: true,
  },
]

interface Subscription {
  id: string
  status: string
  currentPeriodEnd: number
  cancelAtPeriodEnd: boolean
  priceId: string
}

export function BillingContent() {
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    fetchSubscription()
  }, [])

  const fetchSubscription = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        setIsLoading(false)
        return
      }

      const response = await fetch("/api/stripe/subscription", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setSubscription(data.subscription)
      }
    } catch (error) {
      console.error("Error fetching subscription:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCheckout = async (priceId: string) => {
    if (!priceId) {
      toast.error("Price ID is not configured")
      return
    }

    setIsProcessing(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        toast.error("You must be logged in to subscribe")
        return
      }

      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ priceId }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to create checkout session")
      }

      const { url } = await response.json()

      if (!url) {
        throw new Error("Failed to get checkout URL")
      }

      // Redirect to Stripe Checkout
      window.location.href = url
    } catch (error: any) {
      console.error("Error during checkout:", error)
      toast.error(error.message || "Failed to start checkout")
    } finally {
      setIsProcessing(false)
    }
  }

  const handleManageBilling = async () => {
    setIsProcessing(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        toast.error("You must be logged in")
        return
      }

      const response = await fetch("/api/stripe/create-portal", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to create portal session")
      }

      const { url } = await response.json()
      window.location.href = url
    } catch (error: any) {
      console.error("Error opening billing portal:", error)
      toast.error(error.message || "Failed to open billing portal")
    } finally {
      setIsProcessing(false)
    }
  }

  const getCurrentPlan = () => {
    if (!subscription) return "Free"
    const plan = PLANS.find((p) => p.priceId === subscription.priceId)
    return plan?.name || "Unknown"
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
          Billing & Subscription
        </h1>
        <p className="text-muted-foreground mt-2">Manage your subscription and billing information</p>
      </div>

      {subscription && (
        <Card className="border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Current Subscription
                </CardTitle>
                <CardDescription>Your active subscription details</CardDescription>
              </div>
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
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Plan</p>
                <p className="text-lg font-semibold">{getCurrentPlan()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Next billing date</p>
                <p className="text-lg font-semibold">{formatDate(subscription.currentPeriodEnd)}</p>
              </div>
            </div>
            {subscription.cancelAtPeriodEnd && (
              <div className="p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  Your subscription will cancel at the end of the current billing period.
                </p>
              </div>
            )}
            <Button
              onClick={handleManageBilling}
              disabled={isProcessing}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-md"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Manage Billing
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-2xl font-semibold mb-6 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          Choose Your Plan
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {PLANS.map((plan) => {
            const isCurrentPlan = subscription?.priceId === plan.priceId
            const isPopular = plan.popular

            return (
              <Card
                key={plan.name}
                className={`relative border-2 transition-all duration-200 ${
                  isPopular
                    ? "border-purple-500 dark:border-purple-400 shadow-xl scale-105"
                    : "border-blue-200 dark:border-blue-800"
                } ${
                  isCurrentPlan
                    ? "bg-gradient-to-br from-emerald-50/50 to-green-50/50 dark:from-emerald-950/20 dark:to-green-950/20"
                    : "bg-gradient-to-br from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20"
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0 shadow-md">
                      Most Popular
                    </Badge>
                  </div>
                )}
                <CardHeader>
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <div className="mt-2">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground">/{plan.period}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Check className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  {isCurrentPlan ? (
                    <Button disabled className="w-full" variant="outline">
                      Current Plan
                    </Button>
                  ) : (
                    <Button
                      onClick={() => plan.priceId && handleCheckout(plan.priceId)}
                      disabled={!plan.priceId || isProcessing}
                      className={`w-full ${
                        isPopular
                          ? "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                          : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                      } shadow-md`}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : plan.priceId ? (
                        <>
                          Subscribe
                          <ExternalLink className="w-4 h-4 ml-2" />
                        </>
                      ) : (
                        "Contact Sales"
                      )}
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}

