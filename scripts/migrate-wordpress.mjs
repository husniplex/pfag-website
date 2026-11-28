#!/usr/bin/env node
/**
 * Exports every post and page from the old WordPress site (pfag.com.gh) into a Sanity
 * import file. Nothing on the old site is changed.
 *
 *   npm run migrate:wordpress            # writes migration/posts.ndjson
 *   npx sanity dataset import migration/posts.ndjson production --replace
 *
 * Images stay linked from the old site in the imported body. Re-upload the most
 * important ones in the Studio before the old host is switched off.
 */
import { mkdirSync, writeFileSync } from "node:fs";

const SITE = process.env.WP_SITE || "https://pfag.com.gh";
const API = `${SITE}/wp-json/wp/v2`;

const CATEGORY_MAP = {
  "black stars": "Ghana Black Stars",
  "ghana black stars": "Ghana Black Stars",
  "black queens": "Black Queens",
  "ghana premier league": "Ghana Premier League",
  "ghana women's football": "Women's football",
  "women's football": "Women's football",
  pfag: "PFAG",
};

const decode = (s = "") =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/\[&hellip;\]|&hellip;/g, "…")
    .trim();

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "pfag-migration" } });
  if (res.status === 400) return { items: [], total: 0 }; // past the last page
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return { items: await res.json(), total: Number(res.headers.get("x-wp-totalpages") || 1) };
}

const docs = [];
let page = 1;
let totalPages = 1;
do {
  const { items, total } = await getJson(`${API}/posts?per_page=100&page=${page}&_embed=1`);
  totalPages = total;
  for (const p of items) {
    const terms = (p._embedded?.["wp:term"]?.[0] ?? []).map((t) => decode(t.name));
    const mapped = terms.map((t) => CATEGORY_MAP[t.toLowerCase()]).find(Boolean) ?? "PFAG";
    const author = p._embedded?.author?.[0]?.name;
    const image = p._embedded?.["wp:featuredmedia"]?.[0]?.source_url;
    const excerpt = decode(p.excerpt?.rendered).slice(0, 280);
    const legacyHtml = (image ? `<p><img src="${image}" alt="" /></p>` : "") + (p.content?.rendered ?? "");
    docs.push({
      _id: `wp-post-${p.id}`,
      _type: "post",
      title: decode(p.title?.rendered) || `Post ${p.id}`,
      slug: { _type: "slug", current: p.slug },
      category: mapped,
      publishedAt: new Date(p.date_gmt ? `${p.date_gmt}Z` : p.date).toISOString(),
      author,
      excerpt,
      legacyHtml,
    });
  }
  console.log(`Page ${page}/${totalPages}: ${items.length} posts`);
  page++;
} while (page <= totalPages);

// Pages (History, Values, Board, Ten Reasons to Join, programs...)
const PROGRAM_WORDS = /wash|coach|training|program|education|csr|world coaches/i;
let pagesDone = 0;
page = 1;
do {
  const { items, total } = await getJson(`${API}/pages?per_page=100&page=${page}&_embed=1`);
  totalPages = total;
  for (const p of items) {
    const title = decode(p.title?.rendered);
    if (!title || /^(home|blog|contact|news|gallery|video)/i.test(title)) continue;
    const image = p._embedded?.["wp:featuredmedia"]?.[0]?.source_url;
    docs.push({
      _id: `wp-page-${p.id}`,
      _type: "page",
      title,
      slug: { _type: "slug", current: p.slug },
      section: PROGRAM_WORDS.test(title) ? "Programs" : "About",
      summary: decode(p.excerpt?.rendered).slice(0, 200),
      people: /board/i.test(title) ? "Board" : /legend/i.test(title) ? "Legends" : "None",
      order: p.menu_order ?? 10,
      legacyHtml: (image ? `<p><img src="${image}" alt="" /></p>` : "") + (p.content?.rendered ?? ""),
    });
    pagesDone++;
  }
  page++;
} while (page <= totalPages);
console.log(`Found ${pagesDone} pages`);

mkdirSync("migration", { recursive: true });
writeFileSync("migration/posts.ndjson", docs.map((d) => JSON.stringify(d)).join("\n") + "\n");
console.log(`Wrote ${docs.length} documents to migration/posts.ndjson`);
