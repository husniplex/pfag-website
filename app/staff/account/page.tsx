import ActionForm from "@/components/staff/ActionForm";
import { requireStaff, ROLE_HELP, ROLE_LABELS } from "@/lib/staff/auth";
import { changePassword } from "../_actions/auth";

export const metadata = { title: "My account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ first?: string }> }) {
  const me = await requireStaff(undefined, { allowMustChange: true });
  const { first } = await searchParams;
  return (
    <section className="scard narrow">
      <h1>{me.mustChange || first ? "Choose your password" : "My account"}</h1>
      {me.mustChange ? (
        <p className="lede">Welcome, {me.name.split(" ")[0]}. You signed in with a temporary password. Please choose your own to continue.</p>
      ) : (
        <>
          <p className="lede">{me.name}, {me.email}</p>
          <ul className="roles">
            {me.roles.map((r) => <li key={r}><b>{ROLE_LABELS[r]}</b>: {ROLE_HELP[r]}</li>)}
          </ul>
          <h2 className="h3">Change password</h2>
        </>
      )}
      <ActionForm action={changePassword} submit="Save password" resetOnOk>
        <label>{me.mustChange ? "Temporary password" : "Current password"}<input name="current" type="password" autoComplete="current-password" required /></label>
        <label>New password (at least 10 characters)<input name="password" type="password" minLength={10} autoComplete="new-password" required /></label>
        <label>New password again<input name="confirm" type="password" minLength={10} autoComplete="new-password" required /></label>
      </ActionForm>
    </section>
  );
}
