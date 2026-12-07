"use server";

import { revalidatePath } from "next/cache";
import { callMemberApi } from "@/lib/memberApi";
import { assertStaff } from "@/lib/staff/auth";
import type { FormState } from "./state";

const s = (fd: FormData, k: string, max = 8000) => String(fd.get(k) ?? "").trim().slice(0, max);
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");
const kind = (fd: FormData) => (s(fd, "type") === "message" ? "message" : "application");
const path = (type: string) => (type === "message" ? "/staff/messages" : "/staff/applications");

/** International number for WhatsApp and SMS links; Ghana numbers starting 0 get +233. */
function intl(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return d;
  if (d.startsWith("00")) return d.slice(2);
  if (d.startsWith("0") && d.length === 10) return `233${d.slice(1)}`;
  return d;
}

export async function setStatus(fd: FormData) {
  await assertStaff("membership");
  const type = kind(fd);
  const ids = fd.getAll("ids").map(Number).filter(Boolean);
  const id = Number(s(fd, "id"));
  await callMemberApi("inbox_status", { type, status: s(fd, "status", 20), ids: ids.length ? ids : [id] });
  revalidatePath(path(type));
  if (id) revalidatePath(`${path(type)}/${id}`);
}

export async function reply(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const me = await assertStaff("membership");
    const type = kind(fd);
    const id = Number(s(fd, "id"));
    const channel = s(fd, "channel", 20);
    const body = s(fd, "body");
    if (!body) return { error: "Write your reply first." };
    const phone = s(fd, "phone", 40);
    await callMemberApi("inbox_reply", {
      type,
      id,
      channel,
      subject: s(fd, "subject", 200),
      body,
      staffId: me.id,
      staffName: me.name,
    });
    revalidatePath(`${path(type)}/${id}`);
    revalidatePath(path(type));
    if (channel === "email") return { ok: "Email sent and saved." };
    if (channel === "whatsapp") return { ok: "Saved. Now send it in WhatsApp:", link: `https://wa.me/${intl(phone)}?text=${encodeURIComponent(body)}` };
    if (channel === "sms") return { ok: "Saved. Now send it as a text message:", link: `sms:+${intl(phone)}?body=${encodeURIComponent(body)}` };
    return { ok: channel === "note" ? "Note saved for the team." : "Call logged." };
  } catch (e) {
    return { error: msg(e) };
  }
}
