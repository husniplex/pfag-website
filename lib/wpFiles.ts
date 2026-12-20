import "server-only";
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId, sanityConfigured } from "@/sanity/env";

/**
 * The old WordPress files now live in Sanity. Each asset lists its old paths
 * (e.g. "2017/07/Abedi.jpg") in `wpPaths`. This map turns an old path into its Sanity URL.
 */
const client = sanityConfigured ? createClient({ projectId, dataset, apiVersion, useCdn: true }) : null;

export async function wpFileMap(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (!client) return map;
  try {
    const rows = await client.fetch<{ url: string; wpPaths: string[] }[]>(
      `*[_type in ["sanity.imageAsset", "sanity.fileAsset"] && defined(wpPaths)]{url, wpPaths}`,
      {},
      { next: { revalidate: 3600 } },
    );
    for (const r of rows) for (const p of r.wpPaths) map.set(p, r.url);
  } catch (err) {
    console.error("Sanity file map failed", err);
  }
  return map;
}

/** "/wp-uploads/2017/07/a.jpg" (or a pfag.com.gh/wp-content/uploads link) to its Sanity URL, if moved. */
export function toSanityUrl(map: Map<string, string>, url: string | undefined): string | undefined {
  if (!url) return url;
  const m = /(?:\/wp-uploads\/|\/wp-content\/uploads\/)([^?#]+)/.exec(url);
  if (!m) return url;
  return map.get(decodeURIComponent(m[1])) ?? url;
}

/** Old file address: send it to the Sanity copy, else to the Blob copy. */
export async function redirectOldFile(path: string[]): Promise<Response> {
  const rel = path.map((p) => decodeURIComponent(p)).join("/");
  const url = (await wpFileMap()).get(rel);
  if (url) return Response.redirect(url, 308);
  const blob = process.env.UPLOADS_BASE_URL?.replace(/\/$/, "");
  if (blob) return Response.redirect(`${blob}/wp-content/uploads/${path.join("/")}`, 307);
  return new Response("Not found", { status: 404 });
}
