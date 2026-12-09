import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'A&L · Live dashboard for Etsy sellers',
  description: 'Every sale, payout and buyer message from all your Etsy shops, live on one screen.',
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
