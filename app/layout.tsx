import './globals.css'
import type { Metadata } from 'next'
import PrototypeBanner from '@/components/PrototypeBanner'

export const metadata: Metadata = {
  title: 'CircularAI India - AI Decision Layer for the Battery Lifecycle',
  description: 'AI decision layer for the battery lifecycle',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <PrototypeBanner />
        {children}
      </body>
    </html>
  )
}
