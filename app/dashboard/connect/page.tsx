import { Suspense } from "react"
import { ConnectFacebookContent } from "@/components/connect-facebook-content"

export default function ConnectPage() {
  return (
    <Suspense fallback={
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Connected Accounts</h1>
          <p className="text-muted-foreground mt-2">Manage your social media connections</p>
        </div>
        <div className="flex items-center justify-center py-16">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    }>
      <ConnectFacebookContent />
    </Suspense>
  )
}
