"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { rateLimited } from "@/lib/rateLimit";
import { assertStaff, endStaffSession, getStaff, startStaffSession, type StaffUser } from "@/lib/staff/auth";
import { changeStaffPassword, saveStaff, setupFirstAdmin, staffLogin } from "@/lib/staff/store";
import type { FormState } from "./state";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  if (rateLimited(`staff-login:${await ip()}`, 10, 15 * 60_000)) return { error: "Too many attempts. Please wait 15 minutes." };
  let user: StaffUser;
  try {
    user = await staffLogin(s(fd, "email"), String(fd.get("password") ?? ""));
  } catch (e) {
    return { error: msg(e) };
  }
  await startStaffSession(user);
  redirect(user.mustChange ? "/staff/account?first=1" : "/staff");
}

export async function setup(_: FormState, fd: FormData): Promise<FormState> {
  if (rateLimited(`staff-setup:${await ip()}`, 5, 15 * 60_000)) return { error: "Too many attempts. Please wait 15 minutes." };
  const code = process.env.STAFF_SETUP_CODE ?? "";
  if (code.length < 8 || s(fd, "code") !== code) return { error: "That setup code is not right. It is STAFF_SETUP_CODE in the Vercel settings." };
  if (s(fd, "password") !== s(fd, "confirm")) return { error: "The two passwords don't match." };
  let user: StaffUser;
  try {
    user = await setupFirstAdmin(s(fd, "name"), s(fd, "email"), s(fd, "password"));
  } catch (e) {
    return { error: msg(e) };
  }
  await startStaffSession(user);
  redirect("/staff");
}

export async function logout() {
  await endStaffSession();
  redirect("/staff/login");
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const me = await getStaff();
  if (!me) redirect("/staff/login");
  const password = s(fd, "password");
  if (password !== s(fd, "confirm")) return { error: "The two new passwords don't match." };
  let user: StaffUser;
  try {
    user = await changeStaffPassword(me.id, String(fd.get("current") ?? ""), password);
  } catch (e) {
    return { error: msg(e) };
  }
  await startStaffSession(user); // the password change signed out other devices; keep this one
  if (me.mustChange) redirect("/staff");
  return { ok: "Your password is changed. Other devices are signed out." };
}

export async function saveUser(_: FormState, fd: FormData): Promise<FormState> {
  let me: StaffUser;
  try {
    me = await assertStaff("admin");
  } catch (e) {
    return { error: msg(e) };
  }
  const id = Number(s(fd, "id") || 0);
  const roles = fd.getAll("roles").map(String);
  const active = id === 0 || fd.get("active") === "on";
  if (id === me.id && (!roles.includes("admin") || !active)) {
    return { error: "You can't remove your own administrator access. Ask another administrator." };
  }
  try {
    const user = await saveStaff({ id, name: s(fd, "name"), email: s(fd, "email"), roles, active, password: s(fd, "password") });
    revalidatePath("/staff/users");
    return { ok: id ? `Saved ${user.name}.` : `Account created for ${user.name}. Give them the temporary password; they choose their own when they first sign in.` };
  } catch (e) {
    return { error: msg(e) };
  }
}
