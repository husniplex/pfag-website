import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io" },
      { protocol: "https", hostname: "pfag.com.gh" },
    ],
  },
  // Keep old WordPress links working after the switch.
  async redirects() {
    return [
      { source: "/index.php/category/:path*", destination: "/news", permanent: true },
      { source: "/index.php/:slug((?!category)[^/]+)", destination: "/news/:slug", permanent: true },
      { source: "/index.php", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
