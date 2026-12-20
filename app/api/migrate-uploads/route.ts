import { NextResponse } from "next/server";
import { head, put } from "@vercel/blob";

export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * One-off copy of the old WordPress files into Vercel Blob, keeping each file's path under
 * wp-content/uploads/, so old links keep working once the Namecheap hosting is gone.
 * POST {"paths": ["2017/07/Abedi.jpg", ...]} (at most 25) with the MIGRATE_UPLOADS_SECRET.
 * Files already copied are skipped, so it is safe to run again.
 */
export async function POST(req: Request) {
  const secret = process.env.MIGRATE_UPLOADS_SECRET;
  if (!secret || req.headers.get("x-migrate-secret") !== secret) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  // Copy from the old WordPress address even after the site stops reading WordPress.
  const WP_BASE = (process.env.MIGRATE_SOURCE_URL ?? "https://old.pfag.com.gh").replace(/\/$/, "");
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: "WordPress or Blob not configured." }, { status: 503 });

  const body = (await req.json().catch(() => null)) as { paths?: unknown } | null;
  const paths = Array.isArray(body?.paths) ? body.paths.filter((p): p is string => typeof p === "string" && /^\d{4}\/\d{2}\/[^/]+$/.test(p) && !p.split("/").includes("..")) : [];
  if (!paths.length || paths.length > 25) return NextResponse.json({ error: "Send 1 to 25 paths like 2017/07/photo.jpg." }, { status: 400 });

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
        const blob = await put(pathname, src.body, {
          access: "public",
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: src.headers.get("content-type") ?? undefined,
          cacheControlMaxAge: 31536000,
          multipart: size > 20_000_000,
        });
        copied.push(blob.url);
      } catch (err) {
        failed.push({ path, error: String(err instanceof Error ? err.message : err) });
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  return NextResponse.json({ copied, skipped, failed });
}
