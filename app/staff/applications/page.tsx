import Link from "next/link";
import { Submit } from "@/components/staff/ActionForm";
import { callMemberApi } from "@/lib/memberApi";
import { requireStaff } from "@/lib/staff/auth";
import { setStatus } from "../_actions/inbox";
import { contactLinks, Filters, loadList, STATUSES, statusLabel, when } from "../_inbox";

export const metadata = { title: "Membership applications" };

export default async function Applications({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireStaff("membership");
  const sp = await searchParams;
  const status = sp.status ?? "new";
  const q = (sp.q ?? "").slice(0, 100);
  const [{ rows, error }, counts] = await Promise.all([
    loadList("application", status, q),
    callMemberApi<{ applications: Record<string, number> }>("inbox_counts", {}).catch(() => null),
  ]);
  return (
    <>
      <div className="stitle row">
        <div>
          <h1>Membership applications</h1>
          <p className="lede">From the membership form and the quick application on the website.</p>
        </div>
        <form method="post" action="/staff/applications/export">
          <input type="hidden" name="status" value="new" />
          <label className="check"><input type="checkbox" name="mark" defaultChecked /><span>Mark them “In progress” after downloading</span></label>
          <button className="btn pri" type="submit">Download new applications (Excel)</button>
        </form>
      </div>
      <Filters type="application" status={status} q={q} counts={counts?.applications} />
      {error && <p className="err" role="alert">{error}</p>}
      <form className="bulk" action={setStatus}>
        <table className="stable">
          <thead>
            <tr><th aria-label="Select" /><th>Received</th><th>Name</th><th>Contact</th><th>Category</th><th>Club</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.status === "new" ? "isnew" : ""}>
                <td><input type="checkbox" name="ids" value={r.id} aria-label={`Select ${r.name}`} /></td>
                <td>{when(r.created_at)}</td>
                <td><Link href={`/staff/applications/${r.id}`}><b>{r.name}</b></Link>{r.source === "website" && !r.surname ? <small> quick form</small> : null}</td>
                <td>{contactLinks(r.phone, r.email)}</td>
                <td>{r.member_type}</td>
                <td>{r.club}</td>
                <td><span className={`st st-${r.status}`}>{statusLabel("application", r.status)}</span>{r.replies ? <small> · {r.replies} repl{r.replies === 1 ? "y" : "ies"}</small> : null}</td>
                <td><Link className="btn sm" href={`/staff/applications/${r.id}`}>Open</Link></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="empty">Nothing here.</td></tr>}
          </tbody>
        </table>
        {rows.length > 0 && (
          <div className="bulkbar">
            <span>With the ticked applications:</span>
            <button className="btn sm" type="submit" formMethod="post" formAction="/staff/applications/export">Download (Excel)</button>
            <input type="hidden" name="type" value="application" />
            <select name="status" aria-label="New status" defaultValue="in_progress">
              {STATUSES.application.map(([k, l]) => <option key={k} value={k}>Mark {l}</option>)}
            </select>
            <Submit label="Apply" className="btn sm" />
          </div>
        )}
      </form>
    </>
  );
}
