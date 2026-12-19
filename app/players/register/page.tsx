import Link from "next/link";
import { redirect } from "next/navigation";
import ActionForm from "@/components/staff/ActionForm";
import PlayerFields from "@/components/players/PlayerFields";
import { getPlayer, playersConfigured } from "@/lib/players/auth";
import { register } from "../_actions";

export const metadata = { title: "Register as a player" };

export default async function Register() {
  if (await getPlayer()) redirect("/players");
  if (!playersConfigured) redirect("/players/login");
  return (
    <section className="scard narrow wide">
      <h1>Register as a player</h1>
      <p className="lede">Create your PFAG player account. The membership team checks every new account, and you can sign in straight away to follow its progress.</p>
      <ActionForm action={register} submit="Create my account">
        <PlayerFields />
        <p className="hint">Give at least an email or a mobile number. You sign in with either one.</p>
        <div className="row2">
          <label>Password (at least 10 characters)<input name="password" type="password" minLength={10} autoComplete="new-password" required /></label>
          <label>Password again<input name="confirm" type="password" minLength={10} autoComplete="new-password" required /></label>
        </div>
        <label className="hp" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        <label className="check"><input type="checkbox" name="consent" required /><span>I agree that PFAG keeps these details to manage my membership and contact me about it.</span></label>
      </ActionForm>
      <p className="hint">Already registered? <Link href="/players/login">Sign in</Link></p>
    </section>
  );
}
