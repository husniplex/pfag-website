import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/staff/ActionForm";
import PlayerFields from "@/components/players/PlayerFields";
import { getPlayerById, PLAYER_STATUSES, playerStatusLabel } from "@/lib/players/store";
import { requireStaff } from "@/lib/staff/auth";
import { savePlayer } from "../../_actions/players";
import { when } from "../../_inbox";

export const metadata = { title: "Player" };

const SOURCE: Record<string, string> = { website: "Registered on the website", staff: "Added by staff", import: "Imported from a spreadsheet", application: "From a membership application" };

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("membership");
  const { id } = await params;
  const p = await getPlayerById(Number(id)).catch(() => null);
  if (!p) notFound();
  return (
    <>
      <p><Link href="/staff/players">← All players</Link></p>
      <div className="stitle">
        <h1>{p.name}</h1>
        <p className="lede">
          {p.membershipNo} · {playerStatusLabel(p.status)} · {SOURCE[p.source] ?? p.source} {when(p.createdAt)}
          {p.approvedAt && <> · approved {when(p.approvedAt)}{p.approvedBy ? ` by ${p.approvedBy}` : ""}</>}
          {" · "}{p.lastLogin ? `last signed in ${when(p.lastLogin)}` : "has not signed in yet"}
          {p.applicationId && <> · <Link href={`/staff/applications/${p.applicationId}`}>application {p.applicationId}</Link></>}
        </p>
      </div>
      <section className="scard">
        <ActionForm action={savePlayer} submit="Save changes">
          <input type="hidden" name="id" value={p.id} />
          <PlayerFields p={p} />
          <div className="row2">
            <label>Status
              <select name="status" defaultValue={p.status}>
                {PLAYER_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
            <label className="check" style={{ alignSelf: "end" }}>
              <input type="checkbox" name="setPassword" />
              <span>{p.hasPassword ? "Give a new temporary password (signs them out everywhere)" : "Give a temporary password so they can sign in"}</span>
            </label>
          </div>
          <label>Team notes (only staff see these)<textarea name="notes" rows={3} defaultValue={p.notes ?? ""} /></label>
        </ActionForm>
      </section>
    </>
  );
}
