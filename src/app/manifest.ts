import type { MetadataRoute } from 'next';

/** Web app manifest: lets phones and computers install A&L as an app (served at /manifest.webmanifest). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/app',
    name: 'A&L Operations HQ',
    short_name: 'A&L',
    description: 'Every sale on a live globe, real profit, buyer messages and sale alerts.',
    start_url: '/app?source=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'any',
    background_color: '#0b0c2c',
    theme_color: '#0b0c2c',
    categories: ['business', 'finance', 'productivity'],
    icons: [
      { src: '/icons/icon-192-c.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512-c.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512-c.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Dashboard', url: '/app', icons: [{ src: '/icons/icon-192-c.png', sizes: '192x192' }] },
      { name: 'Settings', url: '/settings', icons: [{ src: '/icons/icon-192-c.png', sizes: '192x192' }] },
    ],
  };
}
