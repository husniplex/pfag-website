import type { NextConfig } from "next";

// The current WordPress site, read for news and PDFs until everything is in the Studio.
const WP = (process.env.WP_BASE_URL ?? "https://pfag.com.gh").replace(/\/$/, "");
const wpOn = WP !== "off";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io" },
      { protocol: "https", hostname: "pfag.com.gh" },
      ...(wpOn ? [{ protocol: "https" as const, hostname: new URL(WP).hostname }] : []),
    ],
  },
  // WordPress PDFs are served through this site so the flipbook can read them
  // (the old server does not allow other sites to load its files).
  async rewrites() {
    return wpOn ? [{ source: "/wp-uploads/:path*", destination: `${WP}/wp-content/uploads/:path*` }] : [];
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
