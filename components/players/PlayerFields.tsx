import { MEMBER_TYPES, POSITIONS } from "@/lib/players/store";

type P = Partial<{ firstName: string; surname: string; email: string | null; phone: string | null; dob: string | null; memberType: string | null; club: string | null; position: string | null; country: string | null }>;

/** Name, contact and football details, shared by the player sign-up and the staff player editor. */
export default function PlayerFields({ p = {}, lockIdentity }: { p?: P; lockIdentity?: boolean }) {
  return (
    <>
      {!lockIdentity && (
        <>
          <div className="row2">
            <label>First name<input name="firstName" defaultValue={p.firstName ?? ""} autoComplete="given-name" required /></label>
            <label>Surname<input name="surname" defaultValue={p.surname ?? ""} autoComplete="family-name" required /></label>
          </div>
          <div className="row2">
            <label>Date of birth<input name="dob" type="date" defaultValue={p.dob ?? ""} /></label>
            <label>Membership category
              <select name="memberType" defaultValue={p.memberType ?? ""}>
                <option value="">Choose…</option>
                {MEMBER_TYPES.map((t) => <option key={t}>{t}</option>)}
                {p.memberType && !MEMBER_TYPES.includes(p.memberType) && <option>{p.memberType}</option>}
              </select>
            </label>
          </div>
        </>
      )}
      <div className="row2">
        <label>Email<input name="email" type="email" defaultValue={p.email ?? ""} autoComplete="email" /></label>
        <label>Mobile number<input name="phone" type="tel" defaultValue={p.phone ?? ""} autoComplete="tel" placeholder="024 123 4567" /></label>
      </div>
      <div className="row2">
        <label>Current or last club<input name="club" defaultValue={p.club ?? ""} /></label>
        <label>Position
          <select name="position" defaultValue={p.position ?? ""}>
            <option value="">Choose…</option>
            {POSITIONS.map((t) => <option key={t}>{t}</option>)}
            {p.position && !POSITIONS.includes(p.position) && <option>{p.position}</option>}
          </select>
        </label>
      </div>
      <label>Country you play (or played) in<input name="country" defaultValue={p.country ?? "Ghana"} autoComplete="country-name" /></label>
    </>
  );
}
