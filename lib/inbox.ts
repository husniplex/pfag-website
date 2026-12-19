import "server-only";
import { DbError, isDate, one, phoneKey, q, tx } from "@/lib/db";
import { mailEnabled, sendMail } from "@/lib/mail";

/** Membership applications and contact messages, and the team's replies to them. */

export type InboxType = "application" | "message";
type Item = Record<string, unknown> & { id: number; status: string; email?: string | null; phone?: string | null };

const APP_STATUSES = ["new", "in_progress", "approved", "declined", "closed"];
const MSG_STATUSES = ["new", "in_progress", "answered", "closed"];
const table = (t: InboxType) => (t === "application" ? "applications" : "messages");

/** A registered player with this phone number, if there is one. */
export async function playerByPhone(phone: string | null | undefined): Promise<{ id: number; first_name: string; member_type: string | null; status: string } | null> {
  const key = phoneKey(phone ?? "");
  if (key.length < 9) return null;
  return one("SELECT id, first_name, member_type, status FROM players WHERE phone_key = $1", [key]);
}

/** A file sent with an application: the passport picture or the filled-in membership form. */
export type ApplicationFile = { kind: "photo" | "form"; filename: string; mime: string; data: Buffer };
export type ApplicationFileInfo = { id: number; kind: string; filename: string; mime: string; size: number };

export async function saveApplication(d: Record<string, string>, conditionsAgreed: boolean, files: ApplicationFile[] = []): Promise<void> {
  if (!d.name || phoneKey(d.phone).length < 9) throw new DbError("Name and phone are required");
  const or = (v?: string) => v || null;
  await tx(async (c) => {
    const { rows } = await c.query<{ id: number }>(
      `INSERT INTO applications (name, phone, email, member_type, club, position, country, source,
         surname, first_name, date_of_birth, address, id_number, conditions_agreed, signature, signed_on)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
      [
        d.name, d.phone, or(d.email), or(d.memberType), or(d.club), or(d.position), or(d.country), d.source || "website",
        or(d.surname), or(d.firstName), isDate(d.dob) ? d.dob : null, or(d.address), or(d.idNumber),
        conditionsAgreed, or(d.signature), isDate(d.signedOn) ? d.signedOn : null,
      ],
    );
    for (const f of files) {
      await c.query(
        "INSERT INTO application_files (application_id, kind, filename, mime, size, data) VALUES ($1,$2,$3,$4,$5,$6)",
        [rows[0].id, f.kind, f.filename.slice(0, 200), f.mime, f.data.length, f.data],
      );
    }
  });
}

export async function applicationFiles(applicationId: number): Promise<ApplicationFileInfo[]> {
  return q<ApplicationFileInfo>(
    "SELECT id, kind, filename, mime, size FROM application_files WHERE application_id = $1 ORDER BY kind DESC, id",
    [applicationId],
  );
}

export async function applicationFile(applicationId: number, fileId: number): Promise<(ApplicationFileInfo & { data: Buffer }) | null> {
  return one("SELECT id, kind, filename, mime, size, data FROM application_files WHERE application_id = $1 AND id = $2", [applicationId, fileId]);
}

export async function saveMessage(d: { name: string; phone: string; email: string; topic: string; message: string; isMember: boolean; playerId?: number | null }): Promise<void> {
  const player = d.playerId ? { id: d.playerId } : await playerByPhone(d.phone);
  await q(
    "INSERT INTO messages (name, phone, email, is_member, member_found, player_id, topic, message) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
    [d.name, d.phone || null, d.email || null, d.isMember, Boolean(player), player?.id ?? null, d.topic || null, d.message],
  );
}

export async function inboxCounts(): Promise<{ applications: Record<string, number>; messages: Record<string, number>; players: Record<string, number> }> {
  const grab = async (t: string) =>
    Object.fromEntries((await q<{ status: string; n: number }>(`SELECT status, COUNT(*) AS n FROM ${t} GROUP BY status`)).map((r) => [r.status, Number(r.n)]));
  const [applications, messages, players] = await Promise.all([grab("applications"), grab("messages"), grab("players")]);
  return { applications, messages, players };
}

export async function inboxList(type: InboxType, status: string, search: string) {
  const where: string[] = [];
  const params: unknown[] = [type];
  if (status && status !== "all") {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    where.push(`(name ILIKE $${params.length} OR phone ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }
  return q<Item & { name: string; created_at: string; replies: number }>(
    `SELECT t.*, (SELECT COUNT(*) FROM replies r WHERE r.item_type = $1 AND r.item_id = t.id) AS replies
     FROM ${table(type)} t ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC, id DESC LIMIT 500`,
    params,
  );
}

export async function inboxGet(type: InboxType, id: number) {
  const item = await one<Item>(`SELECT * FROM ${table(type)} WHERE id = $1`, [id]);
  if (!item) return null;
  const replies = await q("SELECT * FROM replies WHERE item_type = $1 AND item_id = $2 ORDER BY created_at, id", [type, id]);
  const player = await playerByPhone(item.phone);
  return { item, replies, memberFound: Boolean(player && player.status === "active"), player, mailEnabled };
}

export async function inboxSetStatus(type: InboxType, status: string, ids: number[]): Promise<void> {
  if (!(type === "application" ? APP_STATUSES : MSG_STATUSES).includes(status)) throw new DbError("Unknown status");
  const clean = ids.filter((n) => Number.isInteger(n) && n > 0);
  if (!clean.length) throw new DbError("Nothing selected");
  await q(`UPDATE ${table(type)} SET status = $1 WHERE id = ANY($2::int[])`, [status, clean]);
}

export async function inboxReply(input: { type: InboxType; id: number; channel: string; subject: string; body: string; staffId: number; staffName: string }): Promise<{ delivered: boolean }> {
  const { type, id, channel, subject, body } = input;
  if (!["email", "whatsapp", "sms", "phone", "note"].includes(channel)) throw new DbError("Unknown channel");
  if (!body) throw new DbError("Write a message first");
  const item = await one<Item>(`SELECT * FROM ${table(type)} WHERE id = $1`, [id]);
  if (!item) throw new DbError("Not found", 404);
  let delivered = false;
  if (channel === "email") {
    if (!item.email) throw new DbError("This person did not give an email address");
    if (!mailEnabled) throw new DbError("Email sending is not set up yet (the SMTP settings on Vercel)", 503);
    delivered = await sendMail(String(item.email), subject || "Your message to PFAG", body);
    if (!delivered) throw new DbError("The email could not be sent. Please try again or call the person.", 502);
  }
  await q(
    "INSERT INTO replies (item_type, item_id, staff_id, staff_name, channel, subject, body, delivered) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
    [type, id, input.staffId || null, input.staffName || null, channel, subject || null, body, delivered],
  );
  // Answering moves a new item along, so the list shows what still needs a reply.
  if (channel !== "note" && item.status === "new") {
    await q(`UPDATE ${table(type)} SET status = $1 WHERE id = $2`, [type === "message" ? "answered" : "in_progress", id]);
  }
  return { delivered };
}

export async function applicationsExport(ids: number[], status: string): Promise<Item[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  if (status && status !== "all") {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (ids.length) {
    params.push(ids);
    where.push(`id = ANY($${params.length}::int[])`);
  }
  return q<Item>(`SELECT * FROM applications ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at, id`, params);
}
