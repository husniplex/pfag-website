import type { NextConfig } from "next";

// The current WordPress site, read for news and PDFs until everything is in the Studio.
const WP = (process.env.WP_BASE_URL ?? "https://pfag.com.gh").replace(/\/$/, "");
const wpOn = WP !== "off";
// Permanent home of the old WordPress files (Vercel Blob, same paths under wp-content/uploads/).
// When set, old file links are served from here instead of the WordPress server.
const UPLOADS = process.env.UPLOADS_BASE_URL?.replace(/\/$/, "");

const OLD_PAGES: Record<string, string> = {
  "1195": "/media#photos",
  "1523": "/about/history",
  "1524": "/about/values",
  "1525": "/about/board-of-directors",
  "3673": "/about/legends",
  "1526": "/about/organisational-chart",
  "1527": "/about/ten-reasons-to-join",
};

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.sanity.io" },
      { protocol: "https", hostname: "pfag.com.gh" },
      ...(wpOn ? [{ protocol: "https" as const, hostname: new URL(WP).hostname }] : []),
      ...(UPLOADS ? [{ protocol: "https" as const, hostname: new URL(UPLOADS).hostname }] : []),
    ],
  },
  // WordPress PDFs are served through this site so the flipbook can read them
  // (the old server does not allow other sites to load its files).
  async rewrites() {
    if (UPLOADS) {
      return [
        { source: "/wp-uploads/:path*", destination: `${UPLOADS}/wp-content/uploads/:path*` },
        { source: "/wp-content/uploads/:path*", destination: `${UPLOADS}/wp-content/uploads/:path*` },
      ];
    }
    if (!wpOn) return [];
    return [
      { source: "/wp-uploads/:path*", destination: `${WP}/wp-content/uploads/:path*` },
      // Once pfag.com.gh points here and WordPress lives on its own address
      // (WP_BASE_URL, e.g. https://old.pfag.com.gh), old links to
      // pfag.com.gh/wp-content/uploads/... (PDFs and photos in older stories) keep working.
      ...(new URL(WP).hostname !== "pfag.com.gh"
        ? [{ source: "/wp-content/uploads/:path*", destination: `${WP}/wp-content/uploads/:path*` }]
        : []),
    ];
  },
  // Keep old WordPress links working after the switch.
  // (Old page links look like pfag.com.gh/?page_id=1195.)
  async redirects() {
    return [
      { source: "/index.php/category/:path*", destination: "/news", permanent: true },
      { source: "/index.php/:slug((?!category)[^/]+)", destination: "/news/:slug", permanent: true },
      { source: "/index.php", destination: "/", permanent: true },
      { source: "/library", destination: "/newsletters", permanent: false },
      ...Object.entries(OLD_PAGES).map(([id, destination]) => ({
        source: "/",
        has: [{ type: "query" as const, key: "page_id", value: id }],
        destination,
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;

