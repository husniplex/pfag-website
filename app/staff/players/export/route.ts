import { NextResponse } from "next/server";
import { allPlayers, playerStatusLabel } from "@/lib/players/store";
import { can, getStaff } from "@/lib/staff/auth";

export const runtime = "nodejs";

/** Registered players as a CSV file that opens in Excel: all of them, or the ticked ones. */
function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))) {
    return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  }
  const me = await getStaff();
  if (!me || me.mustChange || !can(me, "membership")) return NextResponse.redirect(new URL("/staff/login", req.url), 303);
  const fd = await req.formData();
  const ids = fd.getAll("ids").map(Number).filter(Boolean);
  const players = await allPlayers(ids);
  const head = ["PFAG number", "First name", "Surname", "Email", "Phone", "Date of birth", "Category", "Club", "Position", "Country", "Status", "Registered", "Approved", "Last sign-in"];
  const rows = players.map((p) => [p.membershipNo, p.firstName, p.surname, p.email, p.phone, p.dob, p.memberType, p.club, p.position, p.country, playerStatusLabel(p.status), p.createdAt?.slice(0, 10), p.approvedAt?.slice(0, 10), p.lastLogin?.slice(0, 16)]);
  const body = [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new NextResponse("\uFEFF" + body + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pfag-players-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
