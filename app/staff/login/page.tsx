import Link from "next/link";
import { redirect } from "next/navigation";
import ActionForm from "@/components/staff/ActionForm";
import { callMemberApi } from "@/lib/memberApi";
import { getStaff, staffConfigured } from "@/lib/staff/auth";
import { login } from "../_actions/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getStaff()) redirect("/staff");
  if (!staffConfigured) {
    return (
      <section className="scard narrow">
        <h1>Staff sign-in</h1>
        <p className="lede">Staff sign-in switches on once the member API and STAFF_SESSION_SECRET are set on Vercel. See the README, section “Staff area”.</p>
      </section>
    );
  }
  const { needsSetup } = await callMemberApi<{ needsSetup: boolean }>("staff_needs_setup", {}).catch(() => ({ needsSetup: false }));
  if (needsSetup) redirect("/staff/setup");
  return (
    <section className="scard narrow">
      <h1>Staff sign-in</h1>
      <p className="lede">For PFAG administrators, content creators and the membership team.</p>
      <ActionForm action={login} submit="Sign in">
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      </ActionForm>
      <p className="hint">Forgot your password? Ask a PFAG administrator to set a new temporary one. <Link href="/">Back to the website</Link></p>
    </section>
  );
}
