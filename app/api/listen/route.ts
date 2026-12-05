import Anthropic from "@anthropic-ai/sdk";
import { LISTEN_CHUNK, LISTEN_LANGS, type ListenLang } from "@/lib/listen";
import { clientIp, rateLimited } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Reads a short piece of a library document aloud: translates the English into the
 * chosen Ghanaian language, then voices it with Khaya AI (voices trained on native
 * Ghanaian speakers). It is a GET so Vercel's CDN keeps each clip: a page is only
 * translated and voiced once per language, however many people listen.
 */
const KHAYA = process.env.KHAYA_API_URL || "https://translation-api.ghananlp.org";
const KEY = process.env.KHAYA_API_KEY;
const VOICE = process.env.LISTEN_VOICE || "male_low";
const TRANSLATE_MODEL = process.env.LISTEN_TRANSLATE_MODEL || "claude-sonnet-5-5";

/** Khaya translates English into these; Hausa goes through Claude. */
const KHAYA_PAIRS: Partial<Record<ListenLang, string>> = { twi: "eng-twi", gaa: "eng-gaa", dag: "eng-dag", ewe: "eng-ewe" };

function fail(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

async function khaya(path: string, body: unknown): Promise<Response> {
  return fetch(`${KHAYA}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Ocp-Apim-Subscription-Key": KEY!, "Cache-Control": "no-cache" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45_000),
  });
}

async function translate(text: string, lang: ListenLang): Promise<string> {
  const pair = KHAYA_PAIRS[lang];
  if (pair) {
    const res = await khaya("/v2/translate", { in: text, lang: pair });
    if (!res.ok) throw new Error(`Khaya translate ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const out = await res.json();
    return typeof out === "string" ? out : String(out?.translation ?? out?.out ?? "");
  }
  // Hausa: Khaya has a Hausa voice but no English-to-Hausa translation.
  const client = new Anthropic();
  const msg = await client.messages.create({
    model: TRANSLATE_MODEL,
    max_tokens: 2000,
    system:
      "You translate documents of the Professional Footballers' Association of Ghana (PFAG) into Hausa as spoken in Ghana and northern Nigeria, for reading aloud. Write natural, everyday Hausa in Latin script with the hooked letters (ɓ ɗ ƙ ƴ). Keep names of people, clubs and organisations, and write numbers, dates and phone numbers so they read well aloud. Reply with the Hausa translation only.",
    messages: [{ role: "user", content: text }],
  });
  if (msg.stop_reason === "refusal") throw new Error("Translation refused");
  return msg.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const lang = url.searchParams.get("lang") as ListenLang | null;
  const text = (url.searchParams.get("text") ?? "").replace(/\s+/g, " ").trim();
  const voice = LISTEN_LANGS.find((l) => l.id === lang);

  if (!voice) return fail(400, "Unknown language.");
  if (!text || text.length > LISTEN_CHUNK + 50) return fail(400, "Text missing or too long.");
  if (!KEY) return fail(503, "Listening in Ghanaian languages isn't switched on yet.");
  if (lang === "hau" && !process.env.ANTHROPIC_API_KEY) return fail(503, "Hausa isn't switched on yet.");
  // Only this site's own pages may use the voice service.
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return fail(403, "Not allowed.");
  if (rateLimited(`listen:${clientIp(req)}`, 60, 60_000)) return fail(429, "Too many requests. Please wait a minute.");

  try {
    const spoken = lang === "eng" ? text : await translate(text, lang!);
    if (!spoken) return fail(502, "The translation came back empty.");
    const res = await khaya("/tts/v2/synthesize", { text: spoken, language: voice.tts, speaker_id: VOICE, format: "mp3" });
    if (!res.ok) throw new Error(`Khaya TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const audio = await res.arrayBuffer();
    return new Response(audio, {
      headers: {
        "Content-Type": res.headers.get("content-type") || "audio/mpeg",
        // Keep each clip at the edge for a year; the same page in the same language costs nothing after the first listen.
        "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
        // The words being spoken, for the on-screen caption (percent-encoded, as headers are ASCII).
        "X-Spoken-Text": encodeURIComponent(spoken.slice(0, 1500)),
      },
    });
  } catch (err) {
    console.error("Listen failed", lang, err);
    return fail(502, "The voice service didn't answer. Please try again.");
  }
}
