import "server-only";
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId, sanityConfigured } from "@/sanity/env";
import { samplePages, samplePosts, sampleResources, sampleSettings } from "./sample";
import type { Gallery, Media, Page, Person, PfagEvent, Post, Resource, Settings } from "./types";
import { type GalleryMonth, wpAboutPage, wpGallery, wpNewsYears, wpPost, wpPosts, wpPostsForYear, wpResources } from "./wordpress";

const client = sanityConfigured
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: true,
      token: process.env.SANITY_API_READ_TOKEN || undefined,
    })
  : null;

/** Content refreshes every minute, so publishers see changes almost straight away. */
const REVALIDATE = 60;

async function query<T>(groq: string, params: Record<string, unknown> = {}): Promise<T | null> {
  if (!client) return null;
  try {
    return await client.fetch<T>(groq, params, { next: { revalidate: REVALIDATE } });
  } catch (err) {
    console.error("Sanity query failed", err);
    return null;
  }
}

const postFields = `"slug": slug.current, title, category, excerpt, publishedAt, author,
  "imageUrl": mainImage.asset->url, "imageAlt": mainImage.alt`;

export async function getPosts(limit = 30): Promise<Post[]> {
  const rows = await query<Post[]>(
    `*[_type == "post" && defined(slug.current) && publishedAt <= now()] | order(publishedAt desc)[0...$limit]{${postFields}}`,
    { limit },
  );
  if (rows && rows.length) return rows;
  return (await wpPosts(limit)) ?? samplePosts.slice(0, limit);
}

/** Years that have news, newest first (for the year tabs on the News page). */
export async function getNewsYears(): Promise<number[]> {
  const dates = await query<string[]>(`*[_type == "post" && defined(slug.current) && publishedAt <= now()].publishedAt`);
  if (dates && dates.length) return [...new Set(dates.map((d) => Number(d.slice(0, 4))))].sort((a, b) => b - a);
  const wp = await wpNewsYears();
  if (wp) return wp;
  const sample = samplePosts.map((p) => Number(p.publishedAt?.slice(0, 4))).filter(Boolean);
  return sample.length ? [...new Set(sample)].sort((a, b) => b - a) : [new Date().getFullYear()];
}

/** Every post from one year, newest first. */
export async function getPostsForYear(year: number): Promise<Post[]> {
  const rows = await query<Post[]>(
    `*[_type == "post" && defined(slug.current) && publishedAt <= now() && publishedAt >= $from && publishedAt < $to] | order(publishedAt desc){${postFields}}`,
    { from: `${year}-01-01T00:00:00Z`, to: `${year + 1}-01-01T00:00:00Z` },
  );
  if (rows && rows.length) return rows;
  // Same order as getPosts: the Studio once it has news, then WordPress, then the samples.
  if (rows && (await query<number>(`count(*[_type == "post" && defined(slug.current)])`))) return [];
  const wp = await wpPostsForYear(year);
  if (wp) return wp;
  return samplePosts.filter((p) => !p.publishedAt || p.publishedAt.startsWith(String(year)));
}

export async function getPost(slug: string): Promise<Post | null> {
  const row = await query<Post>(
    `*[_type == "post" && slug.current == $slug && publishedAt <= now()][0]{${postFields}, body, legacyHtml}`,
    { slug },
  );
  if (row) return row;
  return (await wpPost(slug)) ?? samplePosts.find((p) => p.slug === slug) ?? null;
}

const resourceFields = `"slug": slug.current, title, subtitle, category, summary,
  "coverColor": coalesce(coverColor, "gold"), "pdfUrl": pdf.asset->url, media[]{title, url}`;

export async function getResources(): Promise<Resource[]> {
  const rows = await query<Resource[]>(
    `*[_type == "resource" && defined(slug.current)] | order(publishedAt desc){${resourceFields}}`,
  );
  if (rows && rows.length) return rows;
  return wpResources() ?? sampleResources;
}

export async function getResource(slug: string): Promise<Resource | null> {
  const row = await query<Resource>(`*[_type == "resource" && slug.current == $slug][0]{${resourceFields}}`, { slug });
  return row ?? (wpResources() ?? sampleResources).find((r) => r.slug === slug) ?? null;
}

export async function getSettings(): Promise<Settings> {
  const row = await query<Partial<Settings>>(`*[_type == "settings"][0]{..., "heroVideoUrl": heroVideo.asset->url, "heroPosterUrl": heroPoster.asset->url}`);
  if (!row) return sampleSettings;
  const merged: Settings = { ...sampleSettings };
  for (const [k, v] of Object.entries(row)) if (v) (merged as Record<string, unknown>)[k] = v;
  return merged;
}

const pageFields = `"slug": slug.current, title, section, summary, people,
  "imageUrl": mainImage.asset->url, "imageAlt": mainImage.alt`;

export async function getPages(section?: Page["section"]): Promise<Page[]> {
  const rows = await query<Page[]>(
    `*[_type == "page" && defined(slug.current) && (!defined($section) || section == $section)] | order(order asc){${pageFields}}`,
    { section: section ?? null },
  );
  const list = rows && rows.length ? rows : samplePages;
  return section ? list.filter((p) => p.section === section) : list;
}

export async function getPage(slug: string): Promise<Page | null> {
  const row = await query<Page>(`*[_type == "page" && slug.current == $slug][0]{${pageFields}, body, legacyHtml}`, { slug });
  if (row) return row;
  const sample = samplePages.find((p) => p.slug === slug) ?? null;
  // Until the About pages are written in the Studio, show the text and photos from the current site.
  const wp = sample ? await wpAboutPage(slug) : null;
  if (sample && wp) {
    return { ...sample, people: "None", legacyHtml: wp.html || undefined, profiles: wp.people, gallery: wp.gallery, teams: wp.teams };
  }
  return sample;
}

export async function getPeople(group: string): Promise<Person[]> {
  const rows = await query<Person[]>(
    `*[_type == "person" && group == $group] | order(order asc){name, group, role, bio, "photoUrl": photo.asset->url}`,
    { group },
  );
  return rows ?? [];
}

export async function getEvents(): Promise<{ upcoming: PfagEvent[]; past: PfagEvent[] }> {
  const rows =
    (await query<PfagEvent[]>(
      `*[_type == "event"] | order(start asc){_id, title, start, end, location, description, link, "imageUrl": image.asset->url}`,
    )) ?? [];
  const now = Date.now();
  const ends = (e: PfagEvent) => new Date(e.end ?? e.start).getTime();
  return {
    upcoming: rows.filter((e) => ends(e) >= now),
    past: rows.filter((e) => ends(e) < now).reverse().slice(0, 12),
  };
}

export async function getGalleries(): Promise<Gallery[]> {
  const rows = await query<Gallery[]>(
    `*[_type == "gallery" && defined(slug.current)] | order(date desc)[0...24]{"slug": slug.current, title, date, "images": images[]{"url": asset->url, caption}}`,
  );
  return rows ?? [];
}

/** Videos added in the staff area or the Studio, newest first. */
export async function getVideos(): Promise<(Media & { description?: string })[]> {
  const rows = await query<(Media & { description?: string })[]>(
    `*[_type == "video" && defined(url) && coalesce(publishedAt, _createdAt) <= now()] | order(coalesce(publishedAt, _createdAt) desc)[0...30]{title, url, description}`,
  );
  return rows ?? [];
}

/** The photo archive from the current site, grouped by year and month. */
export async function getPhotoArchive(): Promise<GalleryMonth[]> {
  return (await wpGallery()) ?? [];
}
