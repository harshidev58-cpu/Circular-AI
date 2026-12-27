import './globals.css'
import type { Metadata } from 'next'
import { Inter, Montserrat } from 'next/font/google'
import PrototypeBanner from '@/components/PrototypeBanner'
import { LanguageProvider } from '@/components/LanguageContext'

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['800'],
  variable: '--font-montserrat',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'CircularAI India - AI Decision Layer for the Battery Lifecycle',
  description: 'Safety-first, uncertainty-aware AI decision layer for EV battery lifecycle triage',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="bg-[#1B1B1B] text-neutral-100 font-sans antialiased">
        <LanguageProvider>
          <PrototypeBanner />
          {children}
        </LanguageProvider>
      </body>
    </html>
  )
}
