/** @type {import('next').NextConfig} */
const nextConfig = {
  // Files read from disk at request time.
  outputFileTracingIncludes: {
    '/app': ['./dashboard/**'],
    '/api/media/[file]': ['./private-media/**'],
  },
  // Security headers on every page: HTTPS only, no framing by other sites, no MIME guessing.
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }];
  },
  // The dashboard asks for its movie songs next to itself (/AL_soundtrack_money.mp3).
  async rewrites() {
    return [{ source: '/:file(AL_soundtrack[a-z_]*\\.mp3)', destination: '/api/media/:file' }];
  },
};
export default nextConfig;
