/** @type {import('next').NextConfig} */
const nextConfig = {
  // Files read from disk at request time.
  outputFileTracingIncludes: {
    '/app': ['./dashboard/**'],
    '/api/media/[file]': ['./private-media/**'],
  },
  // The dashboard asks for its movie songs next to itself (/AL_soundtrack_money.mp3).
  async rewrites() {
    return [{ source: '/:file(AL_soundtrack[a-z_]*\\.mp3)', destination: '/api/media/:file' }];
  },
};
export default nextConfig;
