import "server-only";
import type { Page, Post, Resource } from "./types";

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
/** The old upload files are reachable: on WordPress itself, or copied to Blob (UPLOADS_BASE_URL). */
export const oldFilesAvailable = Boolean(WP_BASE || process.env.UPLOADS_BASE_URL);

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

/** Titles pasted into WordPress can carry markup ("<br><!--StartFragment-->PFAG<br>Marks …"): keep only the words. */
export function plainTitle(html: string) {
  return decodeEntities(html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

/**
 * Post bodies pasted from WhatsApp or Word keep the clipboard's markers and a <br> at the end
 * of every typed line. Drop the markers, turn blank lines into paragraphs, and join lines that
 * were only wrapped (the line before does not end a sentence).
 */
export function tidyPostHtml(html: string) {
  return html
    .replace(/<!--(Start|End)Fragment-->/gi, "")
    .replace(/(<br\s*\/?>\s*){2,}/gi, "</p><p>")
    .replace(/([^.!?:;>\s])\s*<br\s*\/?>\s*(?=[^<\s])/gi, "$1 ")
    .replace(/<p[^>]*>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
    .replace(/<p([^>]*)>(\s|<br\s*\/?>)+/gi, "<p$1>")
    .replace(/(\s|<br\s*\/?>)+<\/p>/gi, "</p>");
}

const FIELDS = "slug,date_gmt,title,excerpt,categories,_links,_embedded";

function toPost(p: WpPost, cats: Record<number, string>): Post {
  const names = p.categories.map((id) => cats[id]).filter((n) => n && !SKIP.has(n));
  const media = p._embedded?.["wp:featuredmedia"]?.[0];
  return {
    slug: p.slug,
    title: plainTitle(p.title.rendered),
    category: names.find((n) => n !== "PFAG") ?? names[0] ?? "PFAG",
    excerpt: plain(p.excerpt.rendered),
    publishedAt: `${p.date_gmt}Z`,
    imageUrl: media?.source_url,
    imageAlt: media?.alt_text || undefined,
    legacyHtml: p.content ? tidyPostHtml(p.content.rendered) : undefined,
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

/** The years that have posts, newest first: from the newest post's year back to the oldest's. */
export async function wpNewsYears(): Promise<number[] | null> {
  const [newest, oldest] = await Promise.all([
    wp<WpPost[]>("/wp/v2/posts&per_page=1&order=desc&_fields=date_gmt", 3600),
    wp<WpPost[]>("/wp/v2/posts&per_page=1&order=asc&_fields=date_gmt", 3600),
  ]);
  const last = Number(newest?.[0]?.date_gmt.slice(0, 4));
  const first = Number(oldest?.[0]?.date_gmt.slice(0, 4));
  if (!last || !first) return null;
  return Array.from({ length: last - first + 1 }, (_, i) => last - i);
}

/** Every post from one year, newest first. */
export async function wpPostsForYear(year: number): Promise<Post[] | null> {
  const cats = await categories();
  const range = `after=${year - 1}-12-31T23:59:59&before=${year + 1}-01-01T00:00:00`;
  const out: Post[] = [];
  for (let page = 1; page <= 5; page++) {
    const rows = await wp<WpPost[]>(`/wp/v2/posts&${range}&per_page=100&page=${page}&_embed=wp:featuredmedia&_fields=${FIELDS}`);
    if (!rows) return page === 1 ? null : out;
    out.push(...rows.map((p) => toPost(p, cats)));
    if (rows.length < 100) break;
  }
  return out;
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
  if (!oldFilesAvailable) return null;
  // With WordPress gone, the same paths are served by this site from the Blob copy.
  return PDFS.map(({ path, ...r }) => ({ ...r, pdfUrl: `${WP_BASE}/wp-content/uploads/${path}` }));
}

/** The About pages on the current site, by the slug used on the new site. */
export const WP_ABOUT_PAGES: Record<string, number> = {
  history: 1523,
  values: 1524,
  "board-of-directors": 1525,
  legends: 3673,
  "organisational-chart": 1526,
  "ten-reasons-to-join": 1527,
};

export type WpPerson = NonNullable<Page["profiles"]>[number];
export type WpPage = { title: string; html: string; people?: WpPerson[]; gallery?: string[]; teams?: Page["teams"] };

const text = (h: string) => decodeEntities(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** Upload links go through the site's own /wp-uploads path, so they follow WP_BASE_URL. */
function localUploads(html: string) {
  return html.replace(/https?:\/\/(www\.)?pfag\.com\.gh\/wp-content\/uploads\//gi, "/wp-uploads/");
}

/** The largest medium-sized copy in an <img>'s srcset (about 600–800px wide), else its src. */
function bestSrc(img: string) {
  const src = /\ssrc="([^"]+)"/.exec(img)?.[1] ?? "";
  const set = /\ssrcset="([^"]+)"/.exec(img)?.[1];
  if (!set) return localUploads(src);
  const options = set.split(",").map((s) => {
    const [url, w] = s.trim().split(/\s+/);
    return { url, w: parseInt(w, 10) || 0 };
  });
  const pick = options.filter((o) => o.w >= 600 && o.w <= 800).sort((a, b) => b.w - a.w)[0] ?? options.sort((a, b) => b.w - a.w)[0];
  return localUploads(pick?.url ?? src);
}

function cleanHtml(html: string) {
  return localUploads(html)
    .replace(/\s(srcset|sizes)="[^"]*"/gi, "")
    .replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
    .replace(/<\/ol>\s*<ol start="\d+">/gi, "");
}

/** Board page: one entry per "<h4>Name - Role</h4>", with its photo and biography. */
function boardPeople(html: string): WpPerson[] {
  return html
    .split(/<h4[^>]*>/i)
    .slice(1)
    .map((chunk) => {
      const [headHtml, rest = ""] = chunk.split(/<\/h4>/i);
      const [name, ...role] = text(headHtml).split(/\s+-\s+/);
      const img = /<img[^>]+>/i.exec(rest)?.[0];
      const paras = [...rest.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => text(m[1])).filter(Boolean);
      // The first line repeats the name ("Mr. Abedi Ayew"); drop it.
      if (paras[0] && paras[0].length < 40 && /^(Mr|Ms|Mrs|Dr)\.?/i.test(paras[0])) paras.shift();
      return { name: name.trim(), role: role.join(" - ").trim() || undefined, photo: img ? bestSrc(img) : undefined, bio: paras };
    })
    .filter((p) => p.name);
}

/** Organisational chart as data: each team with its staff (name, role, description). */
function orgTeams(html: string): NonNullable<Page["teams"]> {
  const teams: NonNullable<Page["teams"]> = [];
  const re = /<p>\s*<strong>([^<]+)<\/strong>\s*<\/p>|<h4[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>\s*<\/h4>\s*<\/div>\s*<div[^>]*class="panel-collapse[^"]*"[^>]*>\s*<div class="panel-body">([\s\S]*?)<\/div>/gi;
  for (const m of html.matchAll(re)) {
    if (m[1]) {
      teams.push({ name: text(m[1]).toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()), people: [] });
    } else if (m[2]) {
      if (!teams.length) teams.push({ name: "Team", people: [] });
      const [name, ...role] = text(m[2]).split(/\s+-\s+/);
      const bio = text(m[3] ?? "");
      // Some entries only repeat the name; treat those as having no description yet.
      const hasBio = bio && bio.toLowerCase() !== name.trim().toLowerCase();
      teams[teams.length - 1].people.push({ name: name.trim(), role: role.join(" - ").replace(/\s+/g, " ").trim() || undefined, bio: hasBio ? [bio] : [] });
    }
  }
  return teams.filter((t) => t.people.length);
}

/** Organisational chart: team headings, then a fold-out entry for each person. */
function orgChart(html: string) {
  return html
    .replace(/<p>\s*<strong>([^<]+)<\/strong>\s*<\/p>/gi, (_, t) => `<h2 class="team">${text(t).toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())}</h2>`)
    .replace(
      /<div class="panel panel-default">\s*<div class="panel-heading">\s*<h4[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>\s*<\/h4>\s*<\/div>\s*<div[^>]*class="panel-collapse[^"]*"[^>]*>\s*<div class="panel-body">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/gi,
      (_, head, body) => {
        const [name, ...role] = text(head).split(/\s+-\s+/);
        return `<details class="staff"><summary><b>${name.trim()}</b><span>${role.join(" - ").trim()}</span></summary><p>${text(body)}</p></details>`;
      },
    )
    .replace(/<div id="accordion"[^>]*>|<\/div>/gi, "");
}

export async function wpAboutPage(slug: string): Promise<WpPage | null> {
  const id = WP_ABOUT_PAGES[slug];
  if (!id) return null;
  const row = await wp<{ title: { rendered: string }; content: { rendered: string } }>(`/wp/v2/pages/${id}&_fields=title,content`, 3600);
  if (!row) return null;
  const raw = row.content.rendered;
  const title = decodeEntities(row.title.rendered);
  if (slug === "board-of-directors") return { title, html: "", people: boardPeople(raw) };
  if (slug === "legends") return { title, html: "", gallery: (raw.match(/<img[^>]+>/gi) ?? []).map(bestSrc) };
  if (slug === "organisational-chart") {
    const teams = orgTeams(raw);
    return teams.length ? { title, html: "", teams } : { title, html: cleanHtml(orgChart(raw)) };
  }
  return { title, html: cleanHtml(raw) };
}

export type GalleryPhoto = { full: string; thumb: string; caption?: string };
export type GalleryMonth = { year: number; month: number; photos: GalleryPhoto[] };

/**
 * The photo gallery page on the current site (FooGallery albums), regrouped by the year
 * and month each photo was uploaded, newest first. Duplicates across albums are dropped.
 */
export async function wpGallery(): Promise<GalleryMonth[] | null> {
  const row = await wp<{ content: { rendered: string } }>(`/wp/v2/pages/1195&_fields=content`, 3600);
  if (!row) return null;
  const seen = new Set<string>();
  const groups = new Map<string, GalleryMonth>();
  const items = row.content.rendered.split(/<div class="fg-item\b/).slice(1);
  for (const item of items) {
    const href = /<a[^>]+href="([^"]+)"/.exec(item)?.[1];
    if (!href) continue;
    const path = /\/wp-content\/uploads\/(\d{4})\/(\d{2})\//.exec(href);
    if (!path || seen.has(href)) continue;
    seen.add(href);
    const thumb = /data-src-fg="([^"]+)"/.exec(item)?.[1] ?? /\ssrc="(https?:[^"]+)"/.exec(item)?.[1] ?? href;
    const caption = text(/<div class="fg-caption-inner">([\s\S]*?)<\/div>/.exec(item)?.[1] ?? "") || undefined;
    const key = `${path[1]}-${path[2]}`;
    if (!groups.has(key)) groups.set(key, { year: Number(path[1]), month: Number(path[2]), photos: [] });
    groups.get(key)!.photos.push({ full: localUploads(href), thumb: localUploads(thumb), caption });
  }
  return [...groups.values()].sort((a, b) => b.year - a.year || b.month - a.month);
}
