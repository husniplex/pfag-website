import Link from "next/link";
import { Submit } from "@/components/staff/ActionForm";
import { callMemberApi } from "@/lib/memberApi";
import { requireStaff } from "@/lib/staff/auth";
import { setStatus } from "../_actions/inbox";
import { contactLinks, Filters, loadList, STATUSES, statusLabel, when } from "../_inbox";

export const metadata = { title: "Messages" };

export default async function Messages({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireStaff("membership");
  const sp = await searchParams;
  const status = sp.status ?? "new";
  const q = (sp.q ?? "").slice(0, 100);
  const [{ rows, error }, counts] = await Promise.all([
    loadList("message", status, q),
    callMemberApi<{ messages: Record<string, number> }>("inbox_counts", {}).catch(() => null),
  ]);
  return (
    <>
      <div className="stitle">
        <h1>Messages</h1>
        <p className="lede">Sent by members and the public from the Contact page. Members found in the PFAG members list are marked.</p>
      </div>
      <Filters type="message" status={status} q={q} counts={counts?.messages} />
      {error && <p className="err" role="alert">{error}</p>}
      <form action={setStatus}>
        <input type="hidden" name="type" value="message" />
        <ul className="msgs">
          {rows.map((r) => (
            <li key={r.id} className={r.status === "new" ? "isnew" : ""}>
              <input type="checkbox" name="ids" value={r.id} aria-label={`Select message from ${r.name}`} />
              <Link href={`/staff/messages/${r.id}`}>
                <span className="top">
                  <b>{r.name}</b>
                  {Number(r.member_found) ? <span className="tag">Member</span> : Number(r.is_member) ? <span className="tag warnc">Says member, not found</span> : <span className="tag grey">Not a member</span>}
                  {r.topic && <span className="tag grey">{r.topic}</span>}
                  <small>{when(r.created_at)}</small>
                </span>
                <span className="snip">{String(r.message ?? "").slice(0, 180)}</span>
              </Link>
              <span className="side">
                <span className={`st st-${r.status}`}>{statusLabel("message", r.status)}</span>
                {contactLinks(r.phone, r.email)}
              </span>
            </li>
          ))}
          {!rows.length && <li className="empty">Nothing here.</li>}
        </ul>
        {rows.length > 0 && (
          <div className="bulkbar">
            <span>With the ticked messages:</span>
            <select name="status" aria-label="New status" defaultValue="closed">
              {STATUSES.message.map(([k, l]) => <option key={k} value={k}>Mark {l}</option>)}
            </select>
            <Submit label="Apply" className="btn sm" />
          </div>
        )}
      </form>
    </>
  );
}
