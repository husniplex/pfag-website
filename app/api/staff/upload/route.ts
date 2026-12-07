import { NextResponse } from "next/server";
import { assertStaff } from "@/lib/staff/auth";
import { writeClient } from "@/lib/staff/sanity";
import { relayChunk, relayDelete, relayRead } from "@/lib/memberApi";

export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * Staff uploads (photos and PDFs) into Sanity.
 *
 * The browser sends a file in pieces of up to 3.5 MB (Vercel accepts about 4.5 MB per
 * request). A file in one piece goes straight to Sanity. Bigger files are put back
 * together on the Namecheap member API, then read back here and sent to Sanity.
 *
 * Query: kind=image|file, name, type (MIME), upload (32 hex), index, last=1
 */
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const FILE_TYPES = ["application/pdf"];

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
}

function looksRight(buf: Buffer, type: string): boolean {
  if (type === "application/pdf") return buf.subarray(0, 5).toString("latin1") === "%PDF-";
  if (type === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8;
  if (type === "image/png") return buf.subarray(1, 4).toString("latin1") === "PNG";
  if (type === "image/gif") return buf.subarray(0, 3).toString("latin1") === "GIF";
  if (type === "image/webp") return buf.subarray(8, 12).toString("latin1") === "WEBP";
  return false;
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  try {
    await assertStaff("content");
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 401 });
  }
  const q = new URL(req.url).searchParams;
  const kind = q.get("kind") === "image" ? "image" : "file";
  const type = q.get("type") ?? "";
  const name = (q.get("name") ?? "upload").replace(/[^\w .()-]+/g, "_").slice(0, 120);
  const upload = q.get("upload") ?? "";
  const index = Number(q.get("index") ?? "0");
  const last = q.get("last") === "1";
  if (!(kind === "image" ? IMAGE_TYPES : FILE_TYPES).includes(type)) {
    return NextResponse.json({ error: kind === "image" ? "Please choose a JPG, PNG or WebP photo." : "Please choose a PDF file." }, { status: 400 });
  }
  if (!/^[a-f0-9]{32}$/.test(upload) || !Number.isInteger(index) || index < 0) {
    return NextResponse.json({ error: "Bad upload" }, { status: 400 });
  }

  try {
    const chunk = Buffer.from(await req.arrayBuffer());
    let file: Buffer;
    if (index === 0 && last) {
      file = chunk;
    } else {
      await relayChunk(upload, index, chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer);
      if (!last) return NextResponse.json({ ok: true });
      file = await relayRead(upload);
      void relayDelete(upload);
    }
    if (!looksRight(file, type)) return NextResponse.json({ error: "That file doesn't look like a real photo or PDF." }, { status: 400 });
    const asset = await writeClient().assets.upload(kind, file, { filename: name, contentType: type });
    return NextResponse.json({ ok: true, assetId: asset._id, url: asset.url });
  } catch (err) {
    console.error("Staff upload failed", err);
    return NextResponse.json({ error: (err as Error).message || "Upload failed. Please try again." }, { status: 502 });
  }
}
