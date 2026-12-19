import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { dbConfigured } from "@/lib/db";
import { endSession, readSession, sessionsConfigured, startSession } from "@/lib/session";
import { getPlayerById, type Player } from "./store";

/** Player sign-in for the website. Same cookie design as the staff area, with its own cookie. */

export const playersConfigured = dbConfigured && sessionsConfigured;

export async function startPlayerSession(p: Player, remember: boolean) {
  await startSession("player", p.id, p.sessionVersion, remember);
}

export async function endPlayerSession() {
  await endSession("player");
}

export const getPlayer = cache(async (): Promise<Player | null> => {
  if (!playersConfigured) return null;
  const s = await readSession("player");
  if (!s) return null;
  try {
    const p = await getPlayerById(s.id);
    if (!p || p.status === "suspended" || p.sessionVersion !== s.sv) return null;
    return p;
  } catch (err) {
    console.error("Player check failed", err);
    return null;
  }
});

export async function requirePlayer(opts: { allowMustChange?: boolean } = {}): Promise<Player> {
  const p = await getPlayer();
  if (!p) redirect("/players/login");
  if (p.mustChange && !opts.allowMustChange) redirect("/players/account?first=1");
  return p;
}
