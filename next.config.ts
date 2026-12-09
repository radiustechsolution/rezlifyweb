import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Client galleries upload full-size photos (up to 25MB each). Next's default cap on request bodies is 10MB.
  experimental: { proxyClientMaxBodySize: "30mb" },
  // Hire moved from /artisans to /hire. Old links (emails, shares, search results) keep working.
  async redirects() {
    return [
      { source: "/artisans", destination: "/hire", permanent: true },
      { source: "/artisans/:path*", destination: "/hire/:path*", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      // Listing photos and profile photos from the live API (stored on the server for now)
      { protocol: "https", hostname: "api.rezlify.com", pathname: "/storage/**" },
      // Profile photos from Google sign-in
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      // Listing photos later (Cloudflare R2 behind our CDN domain)
      { protocol: "https", hostname: "cdn.rezlify.com" },
      // Local Laravel storage while developing
      { protocol: "http", hostname: "localhost", port: "8000" },
      { protocol: "http", hostname: "127.0.0.1", port: "8000" },
    ],
    // Next.js 16 refuses to optimise images from local addresses by default.
    // Allow it only while developing, so photos from php artisan serve show up.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
};

export default nextConfig;
