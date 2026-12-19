import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { dbConfigured } from "@/lib/db";
import { endSession, readSession, sessionsConfigured, startSession } from "@/lib/session";
import { getStaffById } from "./store";

/**
 * Staff sign-in for the PFAG website.
 *
 * Accounts live in the staff table of the website's own database (passwords are hashed
 * with scrypt). After a good sign-in the website sets a signed, http-only cookie. Every staff page re-checks the account, so switching an
 * account off, changing its roles or resetting its password signs that person out.
 */

export type Role = "admin" | "content" | "membership";
export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  content: "Content creator",
  membership: "Membership team",
};
export const ROLE_HELP: Record<Role, string> = {
  admin: "Everything, including creating and managing staff accounts",
  content: "Publish news, photos, videos and resources",
  membership: "Manage registered players, download applications and reply to members and applicants",
};

export type StaffUser = {
  id: number;
  email: string;
  name: string;
  roles: Role[];
  active: boolean;
  mustChange: boolean;
  sessionVersion: number;
  lastLogin?: string | null;
  createdAt?: string;
};

export const staffConfigured = dbConfigured && sessionsConfigured;

export async function startStaffSession(user: StaffUser) {
  await startSession("staff", user.id, user.sessionVersion, false);
}

export async function endStaffSession() {
  await endSession("staff");
}

/** The signed-in staff member, or null. Checked against the database once per request. */
export const getStaff = cache(async (): Promise<StaffUser | null> => {
  if (!staffConfigured) return null;
  const p = await readSession("staff");
  if (!p) return null;
  try {
    const user = await getStaffById(p.id);
    if (!user || !user.active || user.sessionVersion !== p.sv) return null;
    return user;
  } catch (err) {
    console.error("Staff check failed", err);
    return null;
  }
});

export function can(user: StaffUser | null, role: Role): boolean {
  return Boolean(user && (user.roles.includes("admin") || user.roles.includes(role)));
}

/** For staff pages: sends people who aren't signed in, or lack the role, elsewhere. */
export async function requireStaff(role?: Role, opts: { allowMustChange?: boolean } = {}): Promise<StaffUser> {
  const user = await getStaff();
  if (!user) redirect("/staff/login");
  if (user.mustChange && !opts.allowMustChange) redirect("/staff/account?first=1");
  if (role && !can(user, role)) redirect("/staff?denied=1");
  return user;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function assertStaff(role?: Role): Promise<StaffUser> {
  const user = await getStaff();
  if (!user || user.mustChange || (role && !can(user, role))) throw new Error("You don't have access to do that. Please sign in again.");
  return user;
}
