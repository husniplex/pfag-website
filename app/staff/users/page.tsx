import ActionForm from "@/components/staff/ActionForm";
import { listStaff } from "@/lib/staff/store";
import { tempPassword } from "@/lib/passwords";
import { requireStaff, ROLE_HELP, ROLE_LABELS, type Role } from "@/lib/staff/auth";
import { saveUser } from "../_actions/auth";

export const metadata = { title: "Staff accounts" };

const ROLES: Role[] = ["content", "membership", "admin"];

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
  const users = await listStaff();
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
