"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/staff/_actions/state";
import { rateLimited } from "@/lib/rateLimit";
import { endPlayerSession, getPlayer, startPlayerSession } from "@/lib/players/auth";
import { changePlayerPassword, playerLogin, registerPlayer, requestPasswordReset, resetPassword, updateOwnProfile, type Player } from "@/lib/players/store";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "pfag.com.gh";
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  if (rateLimited(`player-login:${await ip()}`, 10, 15 * 60_000)) return { error: "Too many attempts. Please wait 15 minutes." };
  let p: Player;
  try {
    p = await playerLogin(s(fd, "login"), String(fd.get("password") ?? ""));
  } catch (e) {
    return { error: msg(e) };
  }
  await startPlayerSession(p, fd.get("remember") === "on");
  redirect(p.mustChange ? "/players/account?first=1" : "/players");
}

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  if (s(fd, "website")) return { ok: "Thank you." }; // honeypot
  if (rateLimited(`player-register:${await ip()}`, 5, 60 * 60_000)) return { error: "Too many sign-ups from here. Please try again later." };
  if (s(fd, "password") !== s(fd, "confirm")) return { error: "The two passwords don't match." };
  if (fd.get("consent") !== "on") return { error: "Please tick the box so PFAG can keep your details." };
  let p: Player;
  try {
    p = await registerPlayer(
      {
        firstName: s(fd, "firstName"), surname: s(fd, "surname"), email: s(fd, "email"), phone: s(fd, "phone"), dob: s(fd, "dob"),
        memberType: s(fd, "memberType"), club: s(fd, "club"), position: s(fd, "position"), country: s(fd, "country"),
      },
      s(fd, "password"),
    );
  } catch (e) {
    return { error: msg(e) };
  }
  await startPlayerSession(p, true);
  redirect("/players?welcome=1");
}

export async function logout() {
  await endPlayerSession();
  redirect("/players/login");
}

export async function forgot(_: FormState, fd: FormData): Promise<FormState> {
  if (rateLimited(`player-forgot:${await ip()}`, 5, 60 * 60_000)) return { error: "Too many requests. Please try again later." };
  try {
    await requestPasswordReset(s(fd, "login"), await siteUrl());
  } catch (e) {
    return { error: msg(e) };
  }
  return { ok: "If that matches a player account with an email address, we've sent a link to choose a new password. It works for one hour." };
}

export async function reset(_: FormState, fd: FormData): Promise<FormState> {
  if (rateLimited(`player-reset:${await ip()}`, 10, 60 * 60_000)) return { error: "Too many attempts. Please try again later." };
  if (s(fd, "password") !== s(fd, "confirm")) return { error: "The two passwords don't match." };
  let p: Player;
  try {
    p = await resetPassword(s(fd, "token"), s(fd, "password"));
  } catch (e) {
    return { error: msg(e) };
  }
  await startPlayerSession(p, false);
  redirect("/players");
}

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const me = await getPlayer();
  if (!me) redirect("/players/login");
  try {
    await updateOwnProfile(me.id, { email: s(fd, "email"), phone: s(fd, "phone"), club: s(fd, "club"), position: s(fd, "position"), country: s(fd, "country") });
  } catch (e) {
    return { error: msg(e) };
  }
  revalidatePath("/players");
  return { ok: "Your details are saved." };
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const me = await getPlayer();
  if (!me) redirect("/players/login");
  if (s(fd, "password") !== s(fd, "confirm")) return { error: "The two new passwords don't match." };
  let p: Player;
  try {
    p = await changePlayerPassword(me.id, String(fd.get("current") ?? ""), s(fd, "password"));
  } catch (e) {
    return { error: msg(e) };
  }
  await startPlayerSession(p, true); // other devices are signed out; keep this one
  if (me.mustChange) redirect("/players");
  return { ok: "Your password is changed. Other devices are signed out." };
}
