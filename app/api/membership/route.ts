import { NextResponse } from "next/server";
import { getSettings } from "@/lib/content";
import { callMemberApi, memberApiConfigured } from "@/lib/memberApi";
import { clientIp, rateLimited } from "@/lib/rateLimit";

export const runtime = "nodejs";

const FIELDS = [
  "name", "phone", "email", "memberType", "club", "position", "country",
  // The full membership form (same fields as PFAG-Membership-Form.pdf)
  "surname", "firstName", "dob", "address", "idNumber", "signature", "signedOn", "form",
] as const;

export async function POST(req: Request) {
  if (rateLimited(`apply:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || body.action !== "apply") return NextResponse.json({ error: "Unknown request." }, { status: 400 });

  const data: Record<string, string> = {};
  for (const f of FIELDS) data[f] = String(body[f] ?? "").trim().slice(0, 200);
  if (!data.name || !/^[+\d][\d\s-]{8,}$/.test(data.phone) || !body.consent) {
    return NextResponse.json({ error: "Please complete your name, phone number and consent." }, { status: 400 });
  }
  if (data.form === "membership-form" && (!data.surname || !data.firstName || !/^\d{4}-\d{2}-\d{2}$/.test(data.dob) || !data.memberType || !body.conditions || !data.signature)) {
    return NextResponse.json({ error: "Please complete every required part of the membership form." }, { status: 400 });
  }
  if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) {
    return NextResponse.json({ error: "That email address looks incomplete." }, { status: 400 });
  }

  if (!memberApiConfigured) {
    const s = await getSettings();
    return NextResponse.json(
      { error: `Online applications open soon. Until then, please call ${s.phone} or email ${s.email}.` },
      { status: 503 },
    );
  }
  try {
    await callMemberApi("apply", { ...data, conditionsAgreed: Boolean(body.conditions), source: "website" });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Apply failed", err);
    return NextResponse.json({ error: "We couldn't send your application. Please try again or call PFAG." }, { status: 502 });
  }
}
