import './globals.css';
import Script from 'next/script';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'A&L · Live sales HQ for online sellers',
  description: 'Every sale on a live 3D globe, real profit after fees and supplier cost, buyer messages, phone sale alerts and a movie of your month. For Etsy sellers and dropshippers, with Shopify, eBay and Amazon next.',
  applicationName: 'A&L',
  icons: {
    icon: [{ url: '/icons/favicon-32-c.png', sizes: '32x32' }, { url: '/icons/icon-192-c.png', sizes: '192x192' }],
    apple: '/icons/apple-touch-icon-c.png',
  },
  appleWebApp: { capable: true, title: 'A&L', statusBarStyle: 'black-translucent' },
  other: { 'mobile-web-app-capable': 'yes' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Pinch zoom stays on for the public pages (accessibility). The dashboard (/app) sets its own viewport.
  viewportFit: 'cover',
  themeColor: '#0b0c2c',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <Script src="/pwa.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
