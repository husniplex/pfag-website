import Link from "next/link";
import { Submit } from "@/components/staff/ActionForm";
import { inboxCounts } from "@/lib/inbox";
import { listPlayers, PLAYER_STATUSES, playerStatusLabel } from "@/lib/players/store";
import { requireStaff } from "@/lib/staff/auth";
import { bulkPlayerStatus } from "../_actions/players";
import { contactLinks, when } from "../_inbox";

export const metadata = { title: "Registered players" };

const PER_PAGE = 50;
const ST: Record<string, string> = { pending: "new", active: "approved", suspended: "declined" };

export default async function Players({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireStaff("membership");
  const sp = await searchParams;
  const status = sp.status ?? "all";
  const q = (sp.q ?? "").slice(0, 100);
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ players, total }, counts] = await Promise.all([
    listPlayers(status, q, page, PER_PAGE).catch(() => ({ players: [], total: 0 })),
    inboxCounts().catch(() => null),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (p: Record<string, string | number>) => `/staff/players?${new URLSearchParams({ status, ...(q ? { q } : {}), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) })}`;
  const tabs: [string, string][] = [["all", "All"], ...PLAYER_STATUSES];
  return (
    <>
      <div className="stitle row">
        <div>
          <h1>Registered players</h1>
          <p className="lede">Players who can sign in at <b>/players</b>. New sign-ups wait for approval; switched-off accounts can&apos;t sign in.</p>
        </div>
        <div className="acts">
          <Link className="btn pri" href="/staff/players/new">Add a player</Link>
          <Link className="btn" href="/staff/players/import">Import from Excel</Link>
          <form method="post" action="/staff/players/export"><button className="btn" type="submit">Download all (Excel)</button></form>
        </div>
      </div>
      <div className="filterbar">
        <nav className="filters" aria-label="Filter by status">
          {tabs.map(([k, label]) => (
            <Link key={k} className="chip" aria-pressed={status === k} href={`/staff/players?status=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}>
              {label}{counts && k !== "all" && counts.players[k] ? ` (${counts.players[k]})` : ""}
            </Link>
          ))}
        </nav>
        <form className="search" action="/staff/players">
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="Search name, phone, email, club or PFAG number" aria-label="Search" />
          <button className="btn sm" type="submit">Search</button>
        </form>
      </div>
      <form action={bulkPlayerStatus}>
        <table className="stable">
          <thead>
            <tr><th aria-label="Select" /><th>Player</th><th>Contact</th><th>Category</th><th>Club</th><th>Status</th><th>Last sign-in</th><th /></tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr key={p.id} className={p.status === "pending" ? "isnew" : ""}>
                <td><input type="checkbox" name="ids" value={p.id} aria-label={`Select ${p.name}`} /></td>
                <td><Link href={`/staff/players/${p.id}`}><b>{p.name}</b></Link><br /><small>{p.membershipNo}</small></td>
                <td>{contactLinks(p.phone, p.email)}</td>
                <td>{p.memberType}</td>
                <td>{p.club}</td>
                <td><span className={`st st-${ST[p.status]}`}>{playerStatusLabel(p.status)}</span>{!p.hasPassword && <small><br />no password yet</small>}</td>
                <td><small>{p.lastLogin ? when(p.lastLogin) : "Never"}</small></td>
                <td><Link className="btn sm" href={`/staff/players/${p.id}`}>Open</Link></td>
              </tr>
            ))}
            {!players.length && <tr><td colSpan={8} className="empty">No players here yet.</td></tr>}
          </tbody>
        </table>
        {players.length > 0 && (
          <div className="bulkbar">
            <span>With the ticked players:</span>
            <button className="btn sm" type="submit" formMethod="post" formAction="/staff/players/export">Download (Excel)</button>
            <select name="status" aria-label="New status" defaultValue="active">
              <option value="active">Approve (active member)</option>
              <option value="suspended">Switch off</option>
              <option value="pending">Back to waiting</option>
            </select>
            <Submit label="Apply" className="btn sm" />
          </div>
        )}
      </form>
      {pages > 1 && (
        <nav className="pagenav" aria-label="Pages">
          {page > 1 && <Link className="btn sm" href={href({ page: page - 1 })}>← Previous</Link>}
          <span>Page {page} of {pages} · {total} players</span>
          {page < pages && <Link className="btn sm" href={href({ page: page + 1 })}>Next →</Link>}
        </nav>
      )}
    </>
  );
}
