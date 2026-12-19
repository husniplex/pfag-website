import Link from "next/link";
import { redirect } from "next/navigation";
import ActionForm from "@/components/staff/ActionForm";
import { getPlayer, playersConfigured } from "@/lib/players/auth";
import { login } from "../_actions";

export const metadata = { title: "Player sign-in" };

export default async function PlayerLogin() {
  if (await getPlayer()) redirect("/players");
  if (!playersConfigured) {
    return (
      <section className="scard narrow">
        <h1>Player sign-in</h1>
        <p className="lede">Player accounts open soon. Until then, please contact PFAG through the <Link href="/contact">Contact page</Link>.</p>
      </section>
    );
  }
  return (
    <section className="scard narrow">
      <h1>Player sign-in</h1>
      <p className="lede">For registered PFAG players, current and former.</p>
      <ActionForm action={login} submit="Sign in">
        <label>Email or phone number<input name="login" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <label className="check"><input type="checkbox" name="remember" defaultChecked /><span>Keep me signed in on this device for 30 days</span></label>
      </ActionForm>
      <p className="hint"><Link href="/players/forgot">Forgot your password?</Link></p>
      <p className="hint">New here? <Link href="/players/register"><b>Register as a player</b></Link></p>
    </section>
  );
}
