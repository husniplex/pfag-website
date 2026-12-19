import { NextResponse } from "next/server";
import { getSettings } from "@/lib/content";
import { dbConfigured } from "@/lib/db";
import { saveMessage } from "@/lib/inbox";
import { getPlayer } from "@/lib/players/auth";
import { clientIp, rateLimited } from "@/lib/rateLimit";

export const runtime = "nodejs";

const TOPICS = ["Membership", "Contract or wages", "Welfare and health", "Programs and events", "Media and partnerships", "Something else"];

/** Messages from the Contact page, saved for the PFAG team to answer in the staff area. */
export async function POST(req: Request) {
  if (rateLimited(`contact:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return NextResponse.json({ error: "Unknown request." }, { status: 400 });
  if (String(b.website ?? "")) return NextResponse.json({ ok: true }); // honeypot field: bots fill it, people don't see it
  const v = (k: string, max = 200) => String(b[k] ?? "").trim().slice(0, max);
  const data = { name: v("name"), phone: v("phone", 40), email: v("email"), topic: v("topic", 60), message: v("message", 4000), isMember: b.isMember === "yes" };
  if (!data.name || !data.message) return NextResponse.json({ error: "Please add your name and your message." }, { status: 400 });
  if (!data.email && !/^[+\d][\d\s-]{8,}$/.test(data.phone)) return NextResponse.json({ error: "Please give a phone number or an email so we can reply." }, { status: 400 });
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) return NextResponse.json({ error: "That email address looks incomplete." }, { status: 400 });
  if (!b.consent) return NextResponse.json({ error: "Please tick the box so we can contact you about your message." }, { status: 400 });
  if (!TOPICS.includes(data.topic)) data.topic = "Something else";

  if (!dbConfigured) {
    const s = await getSettings();
    return NextResponse.json({ error: `Online messages open soon. Until then, please call ${s.phone} or email ${s.email}.` }, { status: 503 });
  }
  try {
    const player = await getPlayer();
    await saveMessage({ ...data, playerId: player?.status === "active" ? player.id : null });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Contact message failed", err);
    return NextResponse.json({ error: "We couldn't send your message. Please try again or call PFAG." }, { status: 502 });
  }
}
