import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Upfront 360° With Tiff & Reco',
  description: 'Two Perspectives. One Conversation.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
