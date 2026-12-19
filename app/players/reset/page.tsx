import Link from "next/link";
import ActionForm from "@/components/staff/ActionForm";
import { reset } from "../_actions";

export const metadata = { title: "Choose a new password" };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <section className="scard narrow">
      <h1>Choose a new password</h1>
      {token ? (
        <ActionForm action={reset} submit="Save password">
          <input type="hidden" name="token" value={token} />
          <label>New password (at least 10 characters)<input name="password" type="password" minLength={10} autoComplete="new-password" required /></label>
          <label>New password again<input name="confirm" type="password" minLength={10} autoComplete="new-password" required /></label>
        </ActionForm>
      ) : (
        <p className="lede">This link is incomplete. <Link href="/players/forgot">Ask for a new one</Link>.</p>
      )}
    </section>
  );
}
