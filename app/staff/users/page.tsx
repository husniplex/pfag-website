import ActionForm from "@/components/staff/ActionForm";
import { callMemberApi } from "@/lib/memberApi";
import { requireStaff, ROLE_HELP, ROLE_LABELS, type Role, type StaffUser } from "@/lib/staff/auth";
import { saveUser } from "../_actions/auth";
import { randomBytes } from "node:crypto";

export const metadata = { title: "Staff accounts" };

const ROLES: Role[] = ["content", "membership", "admin"];

/** An easy-to-read temporary password, e.g. "kite-4821-rain". */
function tempPassword(): string {
  const words = ["goal", "pitch", "kick", "boot", "star", "lion", "eagle", "drum", "gold", "kite", "rain", "sun", "team", "ball", "net"];
  const b = randomBytes(4);
  return `${words[b[0] % words.length]}-${1000 + (b.readUInt16BE(1) % 9000)}-${words[b[3] % words.length]}`;
}

function RoleBoxes({ roles }: { roles: Role[] }) {
  return (
    <fieldset className="checks">
      <legend>Access</legend>
      {ROLES.map((r) => (
        <label key={r} className="check">
          <input type="checkbox" name="roles" value={r} defaultChecked={roles.includes(r)} />
          <span><b>{ROLE_LABELS[r]}</b>: {ROLE_HELP[r]}</span>
        </label>
      ))}
    </fieldset>
  );
}

export default async function UsersPage() {
  const me = await requireStaff("admin");
  const { users } = await callMemberApi<{ users: StaffUser[] }>("staff_list", {});
  return (
    <>
      <div className="stitle">
        <h1>Staff accounts</h1>
        <p className="lede">Create accounts for content creators and the membership team. Each person signs in at <b>/staff</b> with their email and chooses their own password the first time.</p>
      </div>
      <div className="cols">
        <section className="scard">
          <h2 className="h3">Add a person</h2>
          <ActionForm action={saveUser} submit="Create account" resetOnOk>
            <input type="hidden" name="id" value="0" />
            <label>Full name<input name="name" required /></label>
            <label>Email<input name="email" type="email" required /></label>
            <RoleBoxes roles={["content"]} />
            <label>Temporary password<input name="password" defaultValue={tempPassword()} minLength={10} required /></label>
            <p className="hint">Share it with the person directly (by phone or in person). They must change it when they first sign in.</p>
          </ActionForm>
        </section>
        <section>
          <ul className="staffpeople">
            {users.map((u) => (
              <li key={u.id} className={u.active ? "scard" : "scard off"}>
                <details>
                  <summary>
                    <span>
                      <b>{u.name}</b> {u.id === me.id && <em>(you)</em>} {!u.active && <em className="tagoff">switched off</em>}
                      <small>{u.email}</small>
                    </span>
                    <span className="rl">{u.roles.map((r) => ROLE_LABELS[r]).join(", ") || "No access"}</span>
                    <small className="seen">{u.lastLogin ? `Last signed in ${new Date(u.lastLogin.replace(" ", "T") + "Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : "Not signed in yet"}</small>
                  </summary>
                  <ActionForm action={saveUser} submit="Save changes">
                    <input type="hidden" name="id" value={u.id} />
                    <div className="row2">
                      <label>Full name<input name="name" defaultValue={u.name} required /></label>
                      <label>Email<input name="email" type="email" defaultValue={u.email} required /></label>
                    </div>
                    <RoleBoxes roles={u.roles} />
                    <label className="check"><input type="checkbox" name="active" defaultChecked={u.active} /><span>Account is active (untick to switch it off and sign the person out)</span></label>
                    <label>New temporary password (leave empty to keep the current one)<input name="password" minLength={10} autoComplete="off" placeholder={`for example ${tempPassword()}`} /></label>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
