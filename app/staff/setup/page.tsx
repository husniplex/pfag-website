import { redirect } from "next/navigation";
import ActionForm from "@/components/staff/ActionForm";
import { callMemberApi } from "@/lib/memberApi";
import { staffConfigured } from "@/lib/staff/auth";
import { setup } from "../_actions/auth";

export const metadata = { title: "First-time setup" };

export default async function SetupPage() {
  if (!staffConfigured) redirect("/staff/login");
  const { needsSetup } = await callMemberApi<{ needsSetup: boolean }>("staff_needs_setup", {}).catch(() => ({ needsSetup: false }));
  if (!needsSetup) redirect("/staff/login");
  return (
    <section className="scard narrow">
      <h1>Create the first administrator</h1>
      <p className="lede">This page works only once, before any staff account exists. You need the setup code (STAFF_SETUP_CODE in the Vercel settings).</p>
      <ActionForm action={setup} submit="Create administrator">
        <label>Setup code<input name="code" required autoComplete="off" /></label>
        <label>Your name<input name="name" required autoComplete="name" /></label>
        <label>Email<input name="email" type="email" required autoComplete="username" /></label>
        <label>Password (at least 10 characters)<input name="password" type="password" minLength={10} required autoComplete="new-password" /></label>
        <label>Password again<input name="confirm" type="password" minLength={10} required autoComplete="new-password" /></label>
      </ActionForm>
    </section>
  );
}
