import "server-only";
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId, sanityConfigured } from "@/sanity/env";
import { samplePosts, sampleResources, sampleSettings } from "./sample";
import type { Post, Resource, Settings } from "./types";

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
  return rows && rows.length ? rows : samplePosts.slice(0, limit);
}

export async function getPost(slug: string): Promise<Post | null> {
  const row = await query<Post>(
    `*[_type == "post" && slug.current == $slug && publishedAt <= now()][0]{${postFields}, body, legacyHtml}`,
    { slug },
  );
  return row ?? samplePosts.find((p) => p.slug === slug) ?? null;
}

const resourceFields = `"slug": slug.current, title, subtitle, category, summary,
  "coverColor": coalesce(coverColor, "gold"), "pdfUrl": pdf.asset->url, media[]{title, url}`;

export async function getResources(): Promise<Resource[]> {
  const rows = await query<Resource[]>(
    `*[_type == "resource" && defined(slug.current)] | order(publishedAt desc){${resourceFields}}`,
  );
  return rows && rows.length ? rows : sampleResources;
}

export async function getResource(slug: string): Promise<Resource | null> {
  const row = await query<Resource>(`*[_type == "resource" && slug.current == $slug][0]{${resourceFields}}`, { slug });
  return row ?? sampleResources.find((r) => r.slug === slug) ?? null;
}

export async function getSettings(): Promise<Settings> {
  const row = await query<Partial<Settings>>(`*[_type == "settings"][0]`);
  if (!row) return sampleSettings;
  const merged: Settings = { ...sampleSettings };
  for (const [k, v] of Object.entries(row)) if (v) (merged as Record<string, unknown>)[k] = v;
  return merged;
}
