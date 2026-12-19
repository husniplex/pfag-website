"use server";

import { revalidatePath } from "next/cache";
import { assertStaff } from "@/lib/staff/auth";
import { importPlayers, playerFromApplication, setPlayersStatus, staffSavePlayer, type PlayerStatus } from "@/lib/players/store";
import type { FormState } from "./state";

const s = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? "").trim().slice(0, max);
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

function fields(fd: FormData) {
  return {
    firstName: s(fd, "firstName"), surname: s(fd, "surname"), email: s(fd, "email"), phone: s(fd, "phone"), dob: s(fd, "dob"),
    memberType: s(fd, "memberType"), club: s(fd, "club"), position: s(fd, "position"), country: s(fd, "country"),
    status: s(fd, "status", 20), notes: s(fd, "notes"), setPassword: fd.get("setPassword") === "on",
  };
}

export async function savePlayer(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const me = await assertStaff("membership");
    const id = Number(s(fd, "id") || 0);
    const { player, password } = await staffSavePlayer(id, fields(fd), me.name);
    revalidatePath("/staff/players");
    revalidatePath(`/staff/players/${player.id}`);
    const pw = password ? ` Temporary password: ${password} (give it to ${player.firstName} by phone or in person; they choose their own when they first sign in).` : "";
    return { ok: id ? `Saved ${player.name}.${pw}` : `Player account ${player.membershipNo} created for ${player.name}.${pw}` };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function bulkPlayerStatus(fd: FormData) {
  const me = await assertStaff("membership");
  const ids = fd.getAll("ids").map(Number).filter(Boolean);
  if (ids.length) await setPlayersStatus(ids, s(fd, "status", 20), me.name);
  revalidatePath("/staff/players");
}

export async function createFromApplication(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const me = await assertStaff("membership");
    const appId = Number(s(fd, "id"));
    const { player, password } = await playerFromApplication(appId, me.name);
    // No revalidatePath here: refreshing the page would swap this form for "has a player account"
    // and hide the temporary password before the staff member has copied it.
    return { ok: `Player account ${player.membershipNo} created and the application is marked Approved. Temporary password: ${password} (give it to ${player.firstName}; they sign in at /players with their phone or email).` };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function importCsv(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const me = await assertStaff("membership");
    const file = fd.get("file");
    if (!(file instanceof File) || !file.size) return { error: "Choose a CSV file first." };
    if (file.size > 5_000_000) return { error: "That file is too big (5 MB at most)." };
    const status = (s(fd, "status", 20) === "pending" ? "pending" : "active") as PlayerStatus;
    const { added, skipped } = await importPlayers(await file.text(), status, me.name);
    revalidatePath("/staff/players");
    const extra = skipped.length ? ` Skipped ${skipped.length}: ${skipped.slice(0, 8).join("; ")}${skipped.length > 8 ? "; …" : ""}` : "";
    return added || !skipped.length ? { ok: `Added ${added} player${added === 1 ? "" : "s"}.${extra}` } : { error: `No players added.${extra}` };
  } catch (e) {
    return { error: msg(e) };
  }
}
