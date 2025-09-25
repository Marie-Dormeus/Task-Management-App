// app/layout.js
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'TeamTasker - Simple Team Task Management',
  description: 'Organize tasks, collaborate with your team, and stay productive.',
  icons: {
    // Primary icon (used by Next metadata system)
    icon: '/team.svg',

    // Optional explicit fallbacks for browsers that don't like SVG favicons
    shortcut: '/favicon-32x32.png',
    apple: '/apple-touch-icon.png',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      {/* Explicit <head> link fallbacks — metadata will also add tags,
          but these ensure older / picky browsers see the right files */}
      <head>
        <link rel="icon" href="/team.svg" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
      </head>

      <body className={inter.className}>{children}</body>
    </html>
  )
}
