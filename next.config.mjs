/** @type {import('next').NextConfig} */
const nextConfig = {
  // The dashboard page is a single HTML file read from disk at request time.
  outputFileTracingIncludes: { '/app': ['./dashboard/**'] },
};
export default nextConfig;
