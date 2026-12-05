/** Languages offered by the flipbook's Listen button. `tts` is Khaya AI's voice code. */
export const LISTEN_LANGS = [
  { id: "eng", label: "English", tts: "eng" },
  { id: "twi", label: "Twi", tts: "twi" },
  { id: "gaa", label: "Ga", tts: "gaa" },
  { id: "dag", label: "Dagbani", tts: "dag" },
  { id: "hau", label: "Hausa", tts: "hau" },
  { id: "ewe", label: "Ewe", tts: "ewe" },
] as const;

export type ListenLang = (typeof LISTEN_LANGS)[number]["id"];

/** Longest piece of English sent for one clip (Khaya translates up to 1,000 characters at a time). */
export const LISTEN_CHUNK = 600;

/**
 * Splits page text into short pieces at sentence ends, so the first clip is
 * ready quickly and each request stays within the services' limits.
 */
export function chunkText(text: string, max = LISTEN_CHUNK): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [clean];
  const out: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if (s.length > max) {
      if (cur) out.push(cur.trim()), (cur = "");
      for (let i = 0; i < s.length; i += max) {
        // Cut long runs (tables, lists without full stops) at a space.
        let end = Math.min(s.length, i + max);
        const sp = s.lastIndexOf(" ", end);
        if (end < s.length && sp > i + max / 2) end = sp;
        out.push(s.slice(i, end).trim());
        i = end - max;
      }
      continue;
    }
    if ((cur + s).length > max) out.push(cur.trim()), (cur = "");
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter((c) => /[\p{L}\p{N}]/u.test(c));
}
