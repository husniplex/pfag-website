import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { callMemberApi, memberApiConfigured } from "@/lib/memberApi";

/**
 * Staff sign-in for the PFAG website.
 *
 * Accounts live in the pfag_web_staff table on the Namecheap database (passwords are
 * hashed there with bcrypt and never leave it). After a good sign-in the website sets
 * a signed, http-only cookie. Every staff page re-checks the account, so switching an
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
  membership: "Download applications and reply to members and applicants",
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

const COOKIE = "pfag_staff";
const MAX_AGE = 12 * 60 * 60; // 12 hours

function secret(): string {
  const s = process.env.STAFF_SESSION_SECRET ?? "";
  if (s.length < 32) throw new Error("STAFF_SESSION_SECRET must be set (at least 32 characters)");
  return s;
}

export const staffConfigured = memberApiConfigured && (process.env.STAFF_SESSION_SECRET ?? "").length >= 32;

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

type Payload = { id: number; sv: number; exp: number };

function readToken(token: string | undefined): Payload | null {
  if (!token) return null;
  const [data, mac] = token.split(".");
  if (!data || !mac) return null;
  const want = Buffer.from(sign(data));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as Payload;
    return p.exp > Date.now() / 1000 ? p : null;
  } catch {
    return null;
  }
}

export async function startSession(user: StaffUser) {
  const payload: Payload = { id: user.id, sv: user.sessionVersion, exp: Math.floor(Date.now() / 1000) + MAX_AGE };
  const data = b64(JSON.stringify(payload));
  (await cookies()).set(COOKIE, `${data}.${sign(data)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in staff member, or null. Checked against the database once per request. */
export const getStaff = cache(async (): Promise<StaffUser | null> => {
  if (!staffConfigured) return null;
  const p = readToken((await cookies()).get(COOKIE)?.value);
  if (!p) return null;
  try {
    const { user } = await callMemberApi<{ user: StaffUser | null }>("staff_get", { id: p.id });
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
