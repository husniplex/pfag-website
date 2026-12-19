import { NextResponse } from "next/server";
import { getSettings } from "@/lib/content";
import { dbConfigured } from "@/lib/db";
import { saveApplication, type ApplicationFile } from "@/lib/inbox";
import { clientIp, rateLimited } from "@/lib/rateLimit";

export const runtime = "nodejs";

const FIELDS = [
  "name", "phone", "email", "memberType", "club", "position", "country",
  // The full membership form (same fields as PFAG-Membership-Form.pdf)
  "surname", "firstName", "dob", "address", "idNumber", "signature", "signedOn", "form",
] as const;

// Files arrive already made smaller by the browser; these limits stop anything bigger.
const MAX_FILE = { photo: 1024 * 1024, form: 3 * 1024 * 1024 } as const;

/** What a file really is, from its first bytes, whatever its name says. */
function sniff(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  return null;
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

async function readFile(v: FormDataEntryValue | null, kind: "photo" | "form"): Promise<ApplicationFile | string | null> {
  if (!v || typeof v === "string" || !v.size) return null;
  const what = kind === "photo" ? "passport picture" : "membership form";
  if (v.size > MAX_FILE[kind]) return `The ${what} is too big. Please send a smaller file.`;
  const data = Buffer.from(await v.arrayBuffer());
  const mime = sniff(data);
  if (!mime || (kind === "photo" && mime === "application/pdf")) {
    return kind === "photo" ? "The passport picture must be a JPG or PNG photo." : "The membership form must be a PDF or a photo (JPG or PNG).";
  }
  const base = (v.name || what).replace(/\.[^.]+$/, "").replace(/[^\w .-]+/g, "_").trim().slice(0, 80) || kind;
  return { kind, filename: `${base}.${EXT[mime]}`, mime, data };
}

export async function POST(req: Request) {
  if (rateLimited(`apply:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }
  // The forms send multipart form data (so files can come along); JSON still works without files.
  let body: Record<string, unknown> | null = null;
  const files: ApplicationFile[] = [];
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const fd = await req.formData().catch(() => null);
    if (fd) {
      body = {};
      for (const [k, v] of fd.entries()) if (typeof v === "string") body[k] = v;
      for (const [field, kind] of [["photo", "photo"], ["formFile", "form"]] as const) {
        const f = await readFile(fd.get(field), kind);
        if (typeof f === "string") return NextResponse.json({ error: f }, { status: 400 });
        if (f) files.push(f);
      }
    }
  } else {
    body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  }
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

  if (!dbConfigured) {
    const s = await getSettings();
    return NextResponse.json(
      { error: `Online applications open soon. Until then, please call ${s.phone} or email ${s.email}.` },
      { status: 503 },
    );
  }
  try {
    await saveApplication({ ...data, source: "website" }, Boolean(body.conditions), files);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Apply failed", err);
    return NextResponse.json({ error: "We couldn't send your application. Please try again or call PFAG." }, { status: 502 });
  }
}
