import Link from "next/link";
import ActionForm from "@/components/staff/ActionForm";
import PlayerFields from "@/components/players/PlayerFields";
import { requireStaff } from "@/lib/staff/auth";
import { savePlayer } from "../../_actions/players";

export const metadata = { title: "Add a player" };

export default async function NewPlayer() {
  await requireStaff("membership");
  return (
    <>
      <p><Link href="/staff/players">← All players</Link></p>
      <section className="scard narrow wide" style={{ marginTop: 0 }}>
        <h1>Add a player</h1>
        <p className="lede">The player gets a temporary password to give them by phone or in person. They sign in at /players with their email or phone number and choose their own password.</p>
        <ActionForm action={savePlayer} submit="Create player account" resetOnOk>
          <input type="hidden" name="id" value="0" />
          <PlayerFields />
          <label>Status
            <select name="status" defaultValue="active">
              <option value="active">Active member</option>
              <option value="pending">Waiting for approval</option>
            </select>
          </label>
          <label>Team notes (only staff see these)<textarea name="notes" rows={3} /></label>
        </ActionForm>
      </section>
    </>
  );
}
