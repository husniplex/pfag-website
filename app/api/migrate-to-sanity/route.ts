import { NextResponse } from "next/server";
import { writeClient } from "@/lib/staff/sanity";

export const runtime = "nodejs";
export const maxDuration = 300;

const IMAGE = /\.(jpe?g|png|gif|webp|avif)$/i;

/**
 * One-off move of the old WordPress files from the Blob copy into Sanity, locked behind
 * MIGRATE_SECRET. Each asset gets the old path(s) in `wpPaths`, so old links and the archived
 * About pages and gallery can find it.
 *   {"action": "upload", "paths": ["2017/07/Abedi.jpg", ...]}   (at most 20)
 *   {"action": "mutate", "mutations": [...]}                      (Sanity mutations, at most 100)
 */
export async function POST(req: Request) {
  const secret = process.env.MIGRATE_SECRET;
  if (!secret || req.headers.get("x-migrate-secret") !== secret) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const source = process.env.UPLOADS_BASE_URL?.replace(/\/$/, "");
  const body = (await req.json().catch(() => null)) as { action?: string; paths?: unknown; mutations?: unknown } | null;
  const client = writeClient();

  if (body?.action === "mutate") {
    const mutations = Array.isArray(body.mutations) ? body.mutations : [];
    if (!mutations.length || mutations.length > 100) return NextResponse.json({ error: "Send 1 to 100 mutations." }, { status: 400 });
    const res = await client.mutate(mutations as never, { visibility: "sync" });
    return NextResponse.json({ ok: true, results: res.results.length });
  }

  if (body?.action !== "upload" || !source) return NextResponse.json({ error: "Unknown action, or UPLOADS_BASE_URL is not set." }, { status: 400 });
  const paths = Array.isArray(body.paths) ? body.paths.filter((p): p is string => typeof p === "string" && /^\d{4}\/\d{2}\/[^/]+$/.test(p)) : [];
  if (!paths.length || paths.length > 20) return NextResponse.json({ error: "Send 1 to 20 paths." }, { status: 400 });

  const done: Record<string, string> = {};
  const failed: { path: string; error: string }[] = [];
  const queue = [...paths];
  async function worker() {
    for (let path = queue.shift(); path; path = queue.shift()) {
      try {
        const existing = await client.fetch<{ url: string } | null>(`*[_type in ["sanity.imageAsset", "sanity.fileAsset"] && $path in wpPaths][0]{url}`, { path });
        if (existing) { done[path] = existing.url; continue; }
        const src = await fetch(`${source}/wp-content/uploads/${path.split("/").map(encodeURIComponent).join("/")}`, { cache: "no-store" });
        if (!src.ok) throw new Error(`HTTP ${src.status}`);
        const buf = Buffer.from(await src.arrayBuffer());
        const filename = path.split("/").pop()!;
        const asset = await client.assets.upload(IMAGE.test(filename) ? "image" : "file", buf, {
          filename,
          contentType: src.headers.get("content-type") ?? undefined,
          source: { name: "wordpress", id: path },
        });
        // Identical files share one asset, so the asset keeps a list of every old path.
        await client.patch(asset._id).setIfMissing({ wpPaths: [] }).insert("after", "wpPaths[-1]", [path]).commit();
        done[path] = asset.url;
      } catch (err) {
        failed.push({ path, error: String(err instanceof Error ? err.message : err) });
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return NextResponse.json({ done, failed });
}
