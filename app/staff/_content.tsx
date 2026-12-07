import "server-only";
import Link from "next/link";
import Confirm from "@/components/staff/Confirm";
import { can, type StaffUser } from "@/lib/staff/auth";
import { sanityWriteConfigured, writeClient } from "@/lib/staff/sanity";
import { deleteContent } from "./_actions/content";

/** Shared bits for the content creator pages. */

export async function recent<T>(groq: string, params: Record<string, unknown> = {}): Promise<T[]> {
  if (!sanityWriteConfigured) return [];
  try {
    return await writeClient().fetch<T[]>(groq, params, { cache: "no-store" });
  } catch (err) {
    console.error("Staff list failed", err);
    return [];
  }
}

export function NotConnected() {
  return sanityWriteConfigured ? null : (
    <p className="warn">Publishing isn&apos;t connected yet: an administrator needs to set SANITY_API_WRITE_TOKEN on Vercel (see the README). You can look around, but nothing can be saved.</p>
  );
}

export const fmt = (d?: string) =>
  d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" }) : "";

export function mine(me: StaffUser, createdBy?: string) {
  return can(me, "admin") || createdBy === me.email;
}

export function DeleteButton({ id, back, what }: { id: string; back: string; what: string }) {
  return (
    <form action={deleteContent}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="back" value={back} />
      <Confirm label="Delete" question={`Delete ${what} from the website? This can't be undone.`} />
    </form>
  );
}

export function ViewLink({ href }: { href: string }) {
  return <Link className="btn sm" href={href} target="_blank">View</Link>;
}

/** Value for <input type="datetime-local"> in Ghana time (GMT). */
export const localInput = (iso?: string) => (iso ? new Date(iso) : new Date()).toISOString().slice(0, 16);
