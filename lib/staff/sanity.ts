import "server-only";
import { createClient, type SanityClient } from "next-sanity";
import { apiVersion, dataset, projectId, sanityConfigured } from "@/sanity/env";

/**
 * Writes to Sanity on behalf of signed-in content creators, with a server-only
 * token (SANITY_API_WRITE_TOKEN, an "Editor" token from sanity.io/manage > API > Tokens).
 * Staff don't need their own Sanity accounts.
 */
export const sanityWriteConfigured = sanityConfigured && Boolean(process.env.SANITY_API_WRITE_TOKEN);

let client: SanityClient | null = null;
export function writeClient(): SanityClient {
  if (!sanityWriteConfigured) throw new Error("Publishing isn't connected yet: set SANITY_API_WRITE_TOKEN.");
  client ??= createClient({ projectId, dataset, apiVersion, useCdn: false, token: process.env.SANITY_API_WRITE_TOKEN });
  return client;
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 90) || "item"
  );
}

/** A slug not yet used by another document of this type. */
export async function uniqueSlug(type: string, title: string, exceptId?: string): Promise<string> {
  const base = slugify(title);
  const taken = await writeClient().fetch<string[]>(
    `*[_type == $type && slug.current match $pattern && _id != $id && !(_id in path("drafts.**"))].slug.current`,
    { type, pattern: `${base}*`, id: exceptId ?? "" },
  );
  if (!taken.includes(base)) return base;
  for (let i = 2; ; i++) if (!taken.includes(`${base}-${i}`)) return `${base}-${i}`;
}

const key = () => Math.random().toString(36).slice(2, 12);

/**
 * Turns the plain text a creator types into Sanity rich text: a blank line starts a
 * new paragraph and a line starting with "## " is a subheading.
 */
export function textToBlocks(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const heading = p.startsWith("## ");
      return {
        _type: "block",
        _key: key(),
        style: heading ? "h2" : "normal",
        markDefs: [],
        children: [{ _type: "span", _key: key(), text: heading ? p.slice(3).trim() : p, marks: [] }],
      };
    });
}

type Block = { _type: string; style?: string; markDefs?: unknown[]; children?: { text?: string; marks?: string[] }[]; url?: string; title?: string };

/** The reverse of textToBlocks, for editing. Returns null if the body has anything richer. */
export function blocksToText(blocks: Block[] | undefined): { text: string; video?: string } | null {
  if (!blocks?.length) return { text: "" };
  const parts: string[] = [];
  let video: string | undefined;
  for (const b of blocks) {
    if (b._type === "videoEmbed" && !video) {
      video = b.url;
      continue;
    }
    if (b._type !== "block" || !["normal", "h2"].includes(b.style ?? "normal")) return null;
    if (b.markDefs?.length || (b.children ?? []).some((c) => c.marks?.length)) return null;
    const t = (b.children ?? []).map((c) => c.text ?? "").join("");
    parts.push(b.style === "h2" ? `## ${t}` : t);
  }
  return { text: parts.join("\n\n"), video };
}

export { key as newKey };
