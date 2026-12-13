import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Upfront 360° With Tiff & Reco',
  description: 'Two Perspectives. One Conversation.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="#0a0a0f" />
      </head>
      <body className="overscroll-none">{children}</body>
    </html>
  )
}
