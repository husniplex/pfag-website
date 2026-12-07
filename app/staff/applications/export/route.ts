import { NextResponse } from "next/server";
import { callMemberApi } from "@/lib/memberApi";
import { getStaff, can } from "@/lib/staff/auth";

export const runtime = "nodejs";

/**
 * Downloads membership applications as a CSV file that opens in Excel.
 * Posted from the Applications page: either all new ones, or the ticked ones.
 */
const COLUMNS: [string, string][] = [
  ["id", "Ref"],
  ["created_at", "Received"],
  ["status", "Status"],
  ["surname", "Surname"],
  ["first_name", "First name"],
  ["name", "Full name"],
  ["date_of_birth", "Date of birth"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["address", "Address"],
  ["id_number", "ID number"],
  ["member_type", "Category"],
  ["club", "Club"],
  ["position", "Position"],
  ["country", "Country"],
  ["conditions_agreed", "Agreed to conditions"],
  ["signature", "Signature"],
  ["signed_on", "Signed on"],
  ["source", "Source"],
];

function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  // Stop spreadsheet programs running anything typed into the form as a formula.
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
  const status = ids.length ? "" : String(fd.get("status") ?? "new");
  const { items } = await callMemberApi<{ items: Record<string, unknown>[] }>("apps_export", { ids, status });
  if (fd.get("mark") === "on" && items.length) {
    const fresh = items.filter((i) => i.status === "new").map((i) => Number(i.id));
    if (fresh.length) await callMemberApi("inbox_status", { type: "application", status: "in_progress", ids: fresh });
  }
  const lines = [COLUMNS.map(([, h]) => h).join(","), ...items.map((r) => COLUMNS.map(([k]) => cell(k === "conditions_agreed" ? (Number(r[k]) ? "Yes" : "No") : r[k])).join(","))];
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse("﻿" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pfag-applications-${ids.length ? "selected" : status}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
