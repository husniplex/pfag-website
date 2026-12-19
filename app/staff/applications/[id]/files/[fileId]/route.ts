import { NextResponse } from "next/server";
import { applicationFile } from "@/lib/inbox";
import { can, getStaff } from "@/lib/staff/auth";

export const runtime = "nodejs";

/** The passport picture or membership form sent with an application. Membership staff only. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; fileId: string }> }) {
  const me = await getStaff();
  if (!me || me.mustChange || !can(me, "membership")) return NextResponse.redirect(new URL("/staff/login", req.url), 303);
  const { id, fileId } = await params;
  const f = await applicationFile(Number(id), Number(fileId)).catch(() => null);
  if (!f) return new NextResponse("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.has("download");
  return new NextResponse(new Uint8Array(f.data), {
    headers: {
      "Content-Type": f.mime,
      "Content-Length": String(f.data.length),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${f.filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Browsers' own PDF viewers don't run inside a sandbox; pictures can.
      ...(f.mime.startsWith("image/") ? { "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" } : {}),
    },
  });
}
