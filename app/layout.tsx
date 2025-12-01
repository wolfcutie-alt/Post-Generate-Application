import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Toaster } from "sonner"
import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "PostPilot - AI-Powered Social Media Management",
  description: "Create, enhance, and publish social media posts with AI-powered assistance",
  generator: "Nathan",
  icons: {
    icon: [
      {
        url: "/postpilot-logo.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/postpilot-logo.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/postpilot-logo.png",
        type: "image/svg+xml",
      },
    ],
    apple: "/postpilot-logo.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Analytics />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
