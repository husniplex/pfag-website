import ActionForm from "@/components/staff/ActionForm";
import PlayerFields from "@/components/players/PlayerFields";
import { requirePlayer } from "@/lib/players/auth";
import { changePassword, saveProfile } from "../_actions";

export const metadata = { title: "My details" };

export default async function Account() {
  const me = await requirePlayer({ allowMustChange: true });
  if (me.mustChange) {
    return (
      <section className="scard narrow">
        <h1>Choose your password</h1>
        <p className="lede">Welcome, {me.firstName}. You signed in with a temporary password from PFAG. Please choose your own to continue.</p>
        <ActionForm action={changePassword} submit="Save password" resetOnOk>
          <label>Temporary password<input name="current" type="password" autoComplete="current-password" required /></label>
          <label>New password (at least 10 characters)<input name="password" type="password" minLength={10} autoComplete="new-password" required /></label>
          <label>New password again<input name="confirm" type="password" minLength={10} autoComplete="new-password" required /></label>
        </ActionForm>
      </section>
    );
  }
  return (
    <>
      <div className="stitle">
        <h1>My details</h1>
        <p className="lede">{me.name} · {me.membershipNo}. To correct your name, date of birth or category, send a message to the membership team.</p>
      </div>
      <div className="cols">
        <section className="scard">
          <h2 className="h3">Contact and football details</h2>
          <ActionForm action={saveProfile} submit="Save my details">
            <PlayerFields p={me} lockIdentity />
          </ActionForm>
        </section>
        <section className="scard">
          <h2 className="h3">Change password</h2>
          <ActionForm action={changePassword} submit="Save password" resetOnOk>
            <label>Current password<input name="current" type="password" autoComplete="current-password" required /></label>
            <label>New password (at least 10 characters)<input name="password" type="password" minLength={10} autoComplete="new-password" required /></label>
            <label>New password again<input name="confirm" type="password" minLength={10} autoComplete="new-password" required /></label>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
