import "server-only";
import type { Post, Resource } from "./types";

/**
 * Reads news and documents straight from the current PFAG WordPress site, so the new
 * site launches with real content before everything is moved into the Studio.
 *
 * Before pfag.com.gh is pointed at the new site, keep WordPress reachable on another
 * address (for example old.pfag.com.gh) and set WP_BASE_URL to it, or set WP_BASE_URL
 * to "off" once the content has been imported into the Studio.
 */
const RAW = process.env.WP_BASE_URL ?? "https://pfag.com.gh";
export const WP_BASE = RAW === "off" ? "" : RAW.replace(/\/$/, "");
export const wordpressEnabled = Boolean(WP_BASE);

const CATEGORY_NAMES: Record<number, string> = {};
const SKIP = new Set(["Uncategorized", "Menus"]);

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

export function decodeEntities(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
}

function plain(html: string, max = 220) {
  const text = decodeEntities(html.replace(/<p class="readmore">[\s\S]*?(<\/p>|$)/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/\[…\]|\[&hellip;\]/g, "").trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}

async function wp<T>(route: string, revalidate = 300): Promise<T | null> {
  if (!wordpressEnabled) return null;
  try {
    const res = await fetch(`${WP_BASE}/?rest_route=${route}`, {
      headers: { Accept: "application/json" },
      next: { revalidate },
    });
    if (!res.ok || !res.headers.get("content-type")?.includes("json")) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } catch (err) {
    console.error("WordPress read failed", route, err);
    return null;
  }
}

async function categories() {
  if (Object.keys(CATEGORY_NAMES).length) return CATEGORY_NAMES;
  const rows = await wp<{ id: number; name: string }[]>("/wp/v2/categories&per_page=100&_fields=id,name", 3600);
  for (const c of rows ?? []) CATEGORY_NAMES[c.id] = decodeEntities(c.name);
  return CATEGORY_NAMES;
}

type WpPost = {
  slug: string;
  date_gmt: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content?: { rendered: string };
  categories: number[];
  _embedded?: { "wp:featuredmedia"?: { source_url?: string; alt_text?: string }[] };
};

const FIELDS = "slug,date_gmt,title,excerpt,categories,_links,_embedded";

function toPost(p: WpPost, cats: Record<number, string>): Post {
  const names = p.categories.map((id) => cats[id]).filter((n) => n && !SKIP.has(n));
  const media = p._embedded?.["wp:featuredmedia"]?.[0];
  return {
    slug: p.slug,
    title: decodeEntities(p.title.rendered),
    category: names.find((n) => n !== "PFAG") ?? names[0] ?? "PFAG",
    excerpt: plain(p.excerpt.rendered),
    publishedAt: `${p.date_gmt}Z`,
    imageUrl: media?.source_url,
    imageAlt: media?.alt_text || undefined,
    legacyHtml: p.content?.rendered,
  };
}

export async function wpPosts(limit: number): Promise<Post[] | null> {
  const per = Math.min(Math.max(limit, 1), 100);
  const [rows, cats] = await Promise.all([
    wp<WpPost[]>(`/wp/v2/posts&per_page=${per}&_embed=wp:featuredmedia&_fields=${FIELDS}`),
    categories(),
  ]);
  return rows ? rows.map((p) => toPost(p, cats)) : null;
}

/** WordPress stores non-ASCII slugs percent-encoded in lower case (ngbɛshi → ngb%c9%9bshi). */
function wpSlug(slug: string) {
  let s = slug;
  try { s = decodeURIComponent(slug); } catch { /* already decoded */ }
  return encodeURIComponent(s).toLowerCase();
}

export async function wpPost(slug: string): Promise<Post | null> {
  const [rows, cats] = await Promise.all([
    wp<WpPost[]>(`/wp/v2/posts&slug=${wpSlug(slug)}&_embed=wp:featuredmedia&_fields=${FIELDS},content`),
    categories(),
  ]);
  return rows?.[0] ? toPost(rows[0], cats) : null;
}

/**
 * The PDFs in the WordPress media library, tidied up: duplicates removed and clear titles.
 * Paths are relative to WP_BASE so they keep working if WordPress moves to another address.
 */
const PDFS: (Omit<Resource, "pdfUrl"> & { path: string })[] = [
  { slug: "newsletter-issue-2-november", path: "2025/12/Newsletter-Issue-2-November.pdf", title: "Dza Ngbɛshi: November", subtitle: "Newsletter, Issue 2", category: "Newsletters", coverColor: "gold", summary: "PFAG's monthly newsletter: player visits, welfare updates and member stories." },
  { slug: "newsletter-october", path: "2025/11/October-Newsletter-1.pdf", title: "Dza Ngbɛshi: October", subtitle: "Newsletter", category: "Newsletters", coverColor: "green", summary: "PFAG's monthly newsletter: the visit to Police Ladies FC, player welfare and career decisions." },
  { slug: "pfag-membership-form", path: "2015/07/PFAG-Membership-Form.pdf", title: "PFAG membership form", subtitle: "Form", category: "Forms", coverColor: "red", summary: "The printable PFAG membership form." },
  { slug: "fifpro-global-employment-report-2016", path: "2016/12/2016-fifpro-global-employment-report.pdf", title: "FIFPRO Global Employment Report", subtitle: "Report, 2016", category: "Reports", coverColor: "black", summary: "FIFPRO's worldwide survey of footballers' working conditions, including Ghana." },
  { slug: "fifpro-global-employment-report-2016-summary", path: "2015/07/2016-fifpro-global-employment-report_summary.pdf", title: "FIFPRO employment report: summary", subtitle: "Report summary, 2016", category: "Reports", coverColor: "gold", summary: "The short version of FIFPRO's 2016 Global Employment Report." },
];

export function wpResources(): Resource[] | null {
  if (!wordpressEnabled) return null;
  return PDFS.map(({ path, ...r }) => ({ ...r, pdfUrl: `${WP_BASE}/wp-content/uploads/${path}` }));
}
