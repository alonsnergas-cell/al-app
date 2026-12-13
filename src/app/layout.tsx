import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'A&L · Live sales HQ for online sellers',
  description: 'Every sale on a live 3D globe, real profit after fees and supplier cost, buyer messages, Telegram alerts and a movie of your month. For Etsy sellers and dropshippers, with Shopify, eBay and Amazon next.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
