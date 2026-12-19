import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { getSettings } from "@/lib/content";
import { dbConfigured } from "@/lib/db";
import { playerByPhone } from "@/lib/inbox";

type VerifyResult = { member: boolean; firstName?: string; memberType?: string };
import { clientIp, rateLimited } from "@/lib/rateLimit";
import { retrieve } from "@/lib/retrieval";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.ASK_MODEL || "claude-opus-5-5";
const EFFORT = (process.env.ASK_EFFORT || "low") as "low" | "medium" | "high";

type Turn = { role: "user" | "assistant"; text: string };

function systemPrompt(contact: string) {
  return `You are the PFAG Assistant on the website of the Professional Footballers' Association of Ghana (PFAG), the players' union for professional footballers in Ghana and Ghanaians playing abroad, current and former.

Who you help: players, former players, their families, clubs, journalists and fans. Many readers are on a phone and English may be their second language, so answer in short, plain sentences (usually under 150 words). Use the language the question was asked in.

How to answer:
- Base your answer on the PFAG material provided in the user's message. If the material does not cover the question, say so plainly and suggest contacting PFAG; do not invent PFAG policies, fees, dates, names or legal positions.
- General, widely known football facts are fine, but say when something is general guidance rather than PFAG's position.
- For personal disputes, unpaid wages, contract decisions, abuse, discrimination, injury or mental health concerns, give the first practical steps from the material and always direct the person to a PFAG officer. If someone may be in danger, tell them to contact emergency services first.
- Never ask for or repeat passwords, ID numbers or bank details.
- Do not output links yourself; the website shows the source links under your answer.

PFAG contact details: ${contact}`;
}

export async function POST(req: Request) {
  if (rateLimited(`ask:${clientIp(req)}`, 12, 60_000)) {
    return NextResponse.json({ error: "You're asking quickly. Please wait a minute and try again." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as { question?: string; history?: Turn[]; memberPhone?: string } | null;
  const question = body?.question?.toString().trim().slice(0, 1000);
  if (!question) return NextResponse.json({ error: "Please type a question." }, { status: 400 });

  const settings = await getSettings();
  const contact = `phone ${settings.phone}, email ${settings.email}, office: ${settings.address.replace(/\n/g, ", ")}`;

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: `The assistant isn't switched on yet. Please contact PFAG: ${contact}.` },
      { status: 503 },
    );
  }

  // Optional member check against the registered players.
  let member: VerifyResult | null = null;
  const phone = body?.memberPhone?.toString().trim();
  if (phone && dbConfigured) {
    try {
      const p = await playerByPhone(phone);
      member = p && p.status === "active" ? { member: true, firstName: p.first_name, memberType: p.member_type ?? undefined } : { member: false };
    } catch (err) {
      console.error("Member verify failed", err);
    }
  }

  const chunks = await retrieve(question);
  const pdfs = chunks.filter((c) => c.pdfUrl).slice(0, 2);
  const context = chunks.length
    ? chunks.map((c, i) => `[${i + 1}] ${c.title}\n${c.text}`).join("\n\n")
    : "No matching PFAG material was found for this question.";

  const memberNote = phone
    ? member?.member
      ? `The person is a verified PFAG member${member.firstName ? ` named ${member.firstName}` : ""}${member.memberType ? ` (${member.memberType})` : ""}. You may offer member services such as a confidential contract review by a PFAG officer.`
      : "The person says they are a member, but their phone number was not found in the members list. Answer normally and suggest they contact PFAG to update their record or apply on the Membership page."
    : "The person is asking as a member of the public.";

  // Keep the last few turns so follow-up questions make sense; the conversation must start with a user turn.
  const history = (body?.history ?? [])
    .filter((t) => (t.role === "user" || t.role === "assistant") && typeof t.text === "string")
    .slice(-6)
    .map((t) => ({ role: t.role, content: t.text.slice(0, 2000) }));
  while (history.length && history[0].role !== "user") history.shift();
  if (history.length && history[history.length - 1].role === "user") history.pop();

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: EFFORT },
      system: systemPrompt(contact),
      messages: [
        ...history,
        {
          role: "user",
          content: [
            ...pdfs.map((p) => ({
              type: "document" as const,
              source: { type: "url" as const, url: p.pdfUrl! },
              title: p.title,
            })),
            {
              type: "text" as const,
              text: `${memberNote}\n\nPFAG material:\n${context}\n\nQuestion: ${question}`,
            },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({
        answer: `I can't help with that here. Please contact PFAG directly: ${contact}.`,
        sources: [],
      });
    }
    const answer = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    return NextResponse.json({
      answer: answer || `I don't have an answer for that yet. Please contact PFAG: ${contact}.`,
      sources: chunks.slice(0, 3).map((c) => ({ title: c.title, href: c.href })),
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "The assistant is busy. Please try again in a minute." }, { status: 503 });
    }
    if (err instanceof Anthropic.APIError) console.error("Claude API error", err.status, err.message);
    else console.error("Ask failed", err);
    return NextResponse.json({ error: `Sorry, something went wrong. Please contact PFAG: ${contact}.` }, { status: 500 });
  }
}
