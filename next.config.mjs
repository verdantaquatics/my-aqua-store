import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const securityHeaders = [
  // Block the site (especially /stradmn) from being framed by other origins (clickjacking)
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Order IDs appear in URLs; don't leak full URLs to third-party sites
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      // The built-in Featured category duplicated the /featured page (audit: duplicate URLs)
      { source: '/category/featured', destination: '/featured', permanent: true },
    ];
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  outputFileTracingRoot: path.join(__dirname),
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      // Default hero / placeholder images
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
    // Serve the uploaded files as they are (full quality). Resized copies looked
    // noticeably softer, and the originals load fast enough on the CDN.
    // Pages still preload the hero banner and lazy-load images further down.
    unoptimized: true,
  },
};

export default nextConfig;
