import "server-only";
import Link from "next/link";
import { Submit } from "@/components/staff/ActionForm";
import { callMemberApi } from "@/lib/memberApi";
import { setStatus } from "./_actions/inbox";

/** Shared list and thread views for membership applications and messages. */

export type InboxType = "application" | "message";
export type Row = Record<string, string | number | null> & { id: number; name: string; status: string; created_at: string; replies?: number };
export type Reply = { id: number; channel: string; subject?: string | null; body: string; staff_name?: string | null; delivered: number; created_at: string };

export const STATUSES: Record<InboxType, [string, string][]> = {
  application: [["new", "New"], ["in_progress", "In progress"], ["approved", "Approved"], ["declined", "Declined"], ["closed", "Closed"]],
  message: [["new", "New"], ["in_progress", "In progress"], ["answered", "Answered"], ["closed", "Closed"]],
};
export const statusLabel = (type: InboxType, s: string) => STATUSES[type].find(([k]) => k === s)?.[1] ?? s;

const base = (type: InboxType) => (type === "message" ? "/staff/messages" : "/staff/applications");

/** MySQL gives server-local times without a zone; Namecheap servers run on UTC-ish times, so show the date and time as stored. */
export const when = (d?: string | number | null) =>
  d ? new Date(String(d).replace(" ", "T") + "Z").toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) : "";

export async function loadList(type: InboxType, status: string, q: string) {
  try {
    return { rows: (await callMemberApi<{ items: Row[] }>("inbox_list", { type, status, q })).items, error: null };
  } catch (e) {
    return { rows: [] as Row[], error: (e as Error).message };
  }
}

export function Filters({ type, status, q, counts }: { type: InboxType; status: string; q: string; counts?: Record<string, number> }) {
  const tabs: [string, string][] = [...STATUSES[type], ["all", "All"]];
  return (
    <div className="filterbar">
      <nav className="filters" aria-label="Filter by status">
        {tabs.map(([k, label]) => (
          <Link key={k} className="chip" aria-pressed={status === k} href={`${base(type)}?status=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}>
            {label}{counts && k !== "all" && counts[k] ? ` (${counts[k]})` : ""}
          </Link>
        ))}
      </nav>
      <form className="search" action={base(type)}>
        <input type="hidden" name="status" value={status} />
        <input name="q" defaultValue={q} placeholder="Search name, phone or email" aria-label="Search" />
        <button className="btn sm" type="submit">Search</button>
      </form>
    </div>
  );
}

export function StatusForm({ type, id, status }: { type: InboxType; id: number; status: string }) {
  return (
    <form action={setStatus} className="statusform">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <label>Status
        <select name="status" defaultValue={status}>
          {STATUSES[type].map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      <Submit label="Update" className="btn sm" />
    </form>
  );
}

const CHANNEL: Record<string, string> = { email: "Email", whatsapp: "WhatsApp", sms: "Text message", phone: "Phone call", note: "Team note" };

export function Thread({ replies }: { replies: Reply[] }) {
  if (!replies.length) return <p className="hint">No replies yet.</p>;
  return (
    <ol className="thread">
      {replies.map((r) => (
        <li key={r.id} className={r.channel === "note" ? "note" : ""}>
          <div className="meta">
            <b>{CHANNEL[r.channel] ?? r.channel}</b> by {r.staff_name ?? "staff"} · {when(r.created_at)}
            {r.channel === "email" && (r.delivered ? " · sent" : " · not sent")}
          </div>
          {r.subject && <div className="subj">{r.subject}</div>}
          <p>{r.body}</p>
        </li>
      ))}
    </ol>
  );
}

export function contactLinks(phone?: string | number | null, email?: string | number | null) {
  return (
    <span className="contact">
      {phone && <a href={`tel:${String(phone).replace(/\s/g, "")}`}>{phone}</a>}
      {email && <a href={`mailto:${email}`}>{email}</a>}
    </span>
  );
}
