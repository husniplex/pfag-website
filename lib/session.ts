import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Signed, http-only login cookies for staff and players. The cookie holds only the
 * account id, its session version and an expiry; every page re-checks the account in
 * the database, so switching it off or changing its password signs that person out.
 */
export type SessionKind = "staff" | "player";
type Payload = { id: number; sv: number; exp: number };

const COOKIE: Record<SessionKind, string> = { staff: "pfag_staff", player: "pfag_player" };
const MAX_AGE: Record<SessionKind, number> = { staff: 12 * 60 * 60, player: 30 * 24 * 60 * 60 };

function secret(): string {
  return process.env.SESSION_SECRET || process.env.STAFF_SESSION_SECRET || "";
}
export const sessionsConfigured = secret().length >= 32;

const sign = (kind: SessionKind, data: string) => {
  if (!sessionsConfigured) throw new Error("SESSION_SECRET must be set (at least 32 characters)");
  return createHmac("sha256", secret()).update(`${kind}.${data}`).digest("base64url");
};

export async function readSession(kind: SessionKind): Promise<Payload | null> {
  if (!sessionsConfigured) return null;
  const token = (await cookies()).get(COOKIE[kind])?.value;
  if (!token) return null;
  const [data, mac] = token.split(".");
  if (!data || !mac) return null;
  const want = Buffer.from(sign(kind, data));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as Payload;
    return p.exp > Date.now() / 1000 ? p : null;
  } catch {
    return null;
  }
}

export async function startSession(kind: SessionKind, id: number, sessionVersion: number, remember = true) {
  const age = remember ? MAX_AGE[kind] : 12 * 60 * 60;
  const data = Buffer.from(JSON.stringify({ id, sv: sessionVersion, exp: Math.floor(Date.now() / 1000) + age } satisfies Payload)).toString("base64url");
  (await cookies()).set(COOKIE[kind], `${data}.${sign(kind, data)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: age,
  });
}

export async function endSession(kind: SessionKind) {
  (await cookies()).delete(COOKIE[kind]);
}
