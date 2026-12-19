import Link from "next/link";
import ActionForm from "@/components/staff/ActionForm";
import { mailEnabled } from "@/lib/mail";
import { forgot } from "../_actions";

export const metadata = { title: "Forgot password" };

export default function Forgot() {
  return (
    <section className="scard narrow">
      <h1>Forgot your password?</h1>
      {mailEnabled ? (
        <>
          <p className="lede">Enter the email or phone number on your player account. If the account has an email address, we&apos;ll send you a link to choose a new password.</p>
          <ActionForm action={forgot} submit="Send me a link">
            <label>Email or phone number<input name="login" autoComplete="username" required /></label>
          </ActionForm>
        </>
      ) : null}
      <p className="hint">No email on your account? Call or message the PFAG membership team through the <Link href="/contact">Contact page</Link> and they will give you a temporary password.</p>
      <p className="hint"><Link href="/players/login">Back to sign-in</Link></p>
    </section>
  );
}
