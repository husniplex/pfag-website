import Link from "next/link";
import ActionForm from "@/components/staff/ActionForm";
import { requireStaff } from "@/lib/staff/auth";
import { importCsv } from "../../_actions/players";

export const metadata = { title: "Import players" };

export default async function ImportPlayers() {
  await requireStaff("membership");
  return (
    <>
      <p><Link href="/staff/players">← All players</Link></p>
      <section className="scard narrow wide" style={{ marginTop: 0 }}>
        <h1>Import players from Excel</h1>
        <p className="lede">In Excel, choose <b>File › Save As › CSV UTF-8</b>, then upload the file here. The first row must name the columns.</p>
        <p className="hint">Columns it understands: First name, Surname (or one Name column), Email, Phone, Date of birth, Category, Club, Position, Country. Players whose email or phone is already registered are skipped. Imported players have no password yet: they use “Forgot your password?” if they have an email, or you give them a temporary one from their page.</p>
        <ActionForm action={importCsv} submit="Import players">
          <label>CSV file<input name="file" type="file" accept=".csv,text/csv" required /></label>
          <label>Imported players are
            <select name="status" defaultValue="active">
              <option value="active">Active members</option>
              <option value="pending">Waiting for approval</option>
            </select>
          </label>
        </ActionForm>
      </section>
    </>
  );
}
