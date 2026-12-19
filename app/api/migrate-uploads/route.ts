import { NextResponse } from "next/server";
import { head, put } from "@vercel/blob";
import { WP_BASE } from "@/lib/wordpress";

export const runtime = "nodejs";
export const maxDuration = 300;

type Media = { source_url: string; media_details?: { sizes?: Record<string, { source_url: string }> } };

/**
 * One-off copy of the old WordPress media library (originals and every resized copy) into
 * Vercel Blob, keeping each file's path under wp-content/uploads/, so old links keep working
 * once the Namecheap hosting is gone. Called page by page with the MIGRATE_UPLOADS_SECRET.
 */
export async function POST(req: Request) {
  const secret = process.env.MIGRATE_UPLOADS_SECRET;
  if (!secret || req.headers.get("x-migrate-secret") !== secret) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  if (!WP_BASE || !process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: "WordPress or Blob not configured." }, { status: 503 });

  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const per = Math.min(50, Math.max(1, Number(url.searchParams.get("per")) || 10));
  const res = await fetch(`${WP_BASE}/?rest_route=/wp/v2/media&per_page=${per}&page=${page}&orderby=id&order=asc&_fields=source_url,media_details`, { cache: "no-store" });
  if (res.status === 400) return NextResponse.json({ page, done: true, copied: [], skipped: 0, failed: [] });
  if (!res.ok) return NextResponse.json({ error: `WordPress answered ${res.status}` }, { status: 502 });
  const items = (await res.json()) as Media[];
  const totalPages = Number(res.headers.get("x-wp-totalpages")) || 0;

  const paths = new Set<string>();
  for (const m of items) {
    for (const u of [m.source_url, ...Object.values(m.media_details?.sizes ?? {}).map((s) => s.source_url)]) {
      const p = u?.split("/wp-content/uploads/")[1];
      if (p) paths.add(decodeURIComponent(p.split("?")[0]));
    }
  }

  const copied: string[] = [];
  const failed: { path: string; error: string }[] = [];
  let skipped = 0;
  const queue = [...paths];
  async function worker() {
    for (let path = queue.shift(); path; path = queue.shift()) {
      const pathname = `wp-content/uploads/${path}`;
      try {
        if (await head(pathname).then(() => true, () => false)) { skipped++; continue; }
        const src = await fetch(`${WP_BASE}/wp-content/uploads/${path.split("/").map(encodeURIComponent).join("/")}`, { cache: "no-store" });
        if (!src.ok || !src.body) throw new Error(`HTTP ${src.status}`);
        const size = Number(src.headers.get("content-length")) || 0;
        await put(pathname, src.body, {
          access: "public",
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: src.headers.get("content-type") ?? undefined,
          cacheControlMaxAge: 31536000,
          multipart: size > 20_000_000,
        });
        copied.push(path);
      } catch (err) {
        failed.push({ path, error: String(err instanceof Error ? err.message : err) });
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return NextResponse.json({ page, totalPages, done: totalPages > 0 && page >= totalPages, files: paths.size, copied: copied.length, skipped, failed });
}
