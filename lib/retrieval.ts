import "server-only";
import { getPages, getPosts, getResources } from "./content";

export type Chunk = { title: string; href: string; text: string; pdfUrl?: string };

const STOP = new Set("a an and are as at be but by can do for from has have how i if in is it me my of on or our so that the their them they this to was we what when where which who why will with you your".split(" "));

const words = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Gather PFAG content (news + library) as searchable chunks. */
async function corpus(): Promise<Chunk[]> {
  const [posts, resources, pages] = await Promise.all([getPosts(100), getResources(), getPages()]);
  const chunks: Chunk[] = [];
  for (const p of posts) {
    chunks.push({ title: p.title, href: `/news/${p.slug}`, text: [p.category, p.title, p.excerpt].filter(Boolean).join(". ") });
  }
  for (const r of resources) {
    const pages = (r.samplePages ?? []).map((p) => `${p.heading}: ${p.paragraphs.join(" ")}`).join("\n");
    chunks.push({
      title: r.title,
      href: `/library/${r.slug}`,
      text: [r.category, r.title, r.subtitle, r.summary, pages].filter(Boolean).join(". "),
      pdfUrl: r.pdfUrl,
    });
  }
  for (const p of pages) {
    const base = p.section === "Programs" ? "/programs" : "/about";
    chunks.push({ title: p.title, href: `${base}/${p.slug}`, text: [p.section, p.title, p.summary].filter(Boolean).join(". ") });
  }
  return chunks;
}

/** Simple keyword scoring. Good enough for a few hundred documents; swap for embeddings later if needed. */
export async function retrieve(question: string, k = 6): Promise<Chunk[]> {
  const q = new Set(words(question));
  const all = await corpus();
  return all
    .map((c) => {
      const w = words(c.text);
      const title = new Set(words(c.title));
      let score = 0;
      for (const t of w) if (q.has(t)) score += 1;
      for (const t of title) if (q.has(t)) score += 3;
      return { c, score: score / Math.sqrt(w.length + 5) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.c);
}
