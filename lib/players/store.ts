import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { DbError, isDate, isEmail, one, phoneKey, q, tx } from "@/lib/db";
import { mailEnabled, sendMail } from "@/lib/mail";
import { fakeVerify, goodPassword, hashPassword, tempPassword, verifyPassword } from "@/lib/passwords";

/**
 * Registered players: the website's own members database.
 *
 * Players register themselves (status "pending") or are added by the membership team.
 * The team approves them ("active") or switches them off ("suspended"). Players sign in
 * with their email or phone number and a password.
 */

export type PlayerStatus = "pending" | "active" | "suspended";
export const PLAYER_STATUSES: [PlayerStatus, string][] = [
  ["pending", "Waiting for approval"],
  ["active", "Active member"],
  ["suspended", "Switched off"],
];
export const playerStatusLabel = (s: string) => PLAYER_STATUSES.find(([k]) => k === s)?.[1] ?? s;

/** The same categories as the membership form. */
export const MEMBER_TYPES = [
  "Expatriate Professional Player",
  "Retired Professional/Domestic Player",
  "Premier League Player",
  "Semi Professional (Division One, Two and Three Player)",
  "Elite Development/Academy Player",
];
export const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];

export type Player = {
  id: number;
  membershipNo: string;
  firstName: string;
  surname: string;
  name: string;
  email: string | null;
  phone: string | null;
  dob: string | null;
  memberType: string | null;
  club: string | null;
  position: string | null;
  country: string | null;
  status: PlayerStatus;
  hasPassword: boolean;
  mustChange: boolean;
  sessionVersion: number;
  lastLogin: string | null;
  createdAt: string;
  approvedAt: string | null;
  approvedBy: string | null;
  notes: string | null;
  source: string;
  applicationId: number | null;
};

type Row = {
  id: number; first_name: string; surname: string; email: string | null; phone: string | null; date_of_birth: string | null;
  member_type: string | null; club: string | null; position: string | null; country: string | null; status: PlayerStatus;
  password_hash: string; must_change: boolean; session_version: number; failed_logins: number; locked_until: string | null;
  last_login: string | null; created_at: string; approved_at: string | null; approved_by: string | null; notes: string | null;
  source: string; application_id: number | null;
};

export const membershipNo = (id: number) => `PFAG-${String(id).padStart(5, "0")}`;

const pub = (r: Row): Player => ({
  id: r.id,
  membershipNo: membershipNo(r.id),
  firstName: r.first_name,
  surname: r.surname,
  name: `${r.first_name} ${r.surname}`.trim(),
  email: r.email,
  phone: r.phone,
  dob: r.date_of_birth,
  memberType: r.member_type,
  club: r.club,
  position: r.position,
  country: r.country,
  status: r.status,
  hasPassword: Boolean(r.password_hash),
  mustChange: r.must_change,
  sessionVersion: r.session_version,
  lastLogin: r.last_login,
  createdAt: r.created_at,
  approvedAt: r.approved_at,
  approvedBy: r.approved_by,
  notes: r.notes,
  source: r.source,
  applicationId: r.application_id,
});

export type PlayerInput = {
  firstName: string; surname: string; email: string; phone: string; dob: string;
  memberType: string; club: string; position: string; country: string;
};

function clean(i: PlayerInput) {
  const v = (s: string | undefined, max = 200) => (s ?? "").trim().slice(0, max);
  const out = {
    firstName: v(i.firstName, 100),
    surname: v(i.surname, 100),
    email: v(i.email).toLowerCase(),
    phone: v(i.phone, 40),
    dob: v(i.dob, 10),
    memberType: v(i.memberType, 60),
    club: v(i.club),
    position: v(i.position, 40),
    country: v(i.country, 100),
  };
  if (!out.firstName || !out.surname) throw new DbError("Please give a first name and a surname.");
  if (!out.email && !out.phone) throw new DbError("Please give an email address or a phone number.");
  if (out.email && !isEmail(out.email)) throw new DbError("That email address looks incomplete.");
  if (out.phone && phoneKey(out.phone).length < 9) throw new DbError("That phone number looks too short.");
  if (out.dob && !isDate(out.dob)) throw new DbError("Please give the date of birth as a full date.");
  return out;
}

async function assertUnique(email: string, phone: string, exceptId = 0) {
  if (email && (await one("SELECT 1 FROM players WHERE lower(email) = $1 AND id <> $2", [email, exceptId]))) {
    throw new DbError("A player account already uses that email address.", 409);
  }
  if (phone && (await one("SELECT 1 FROM players WHERE phone_key = $1 AND id <> $2", [phoneKey(phone), exceptId]))) {
    throw new DbError("A player account already uses that phone number.", 409);
  }
}

const values = (c: ReturnType<typeof clean>) => [
  c.firstName, c.surname, c.email || null, c.phone || null, c.phone ? phoneKey(c.phone) : null, c.dob || null,
  c.memberType || null, c.club || null, c.position || null, c.country || null,
];

/** A player signs up on the website. The account waits for the membership team's approval. */
export async function registerPlayer(input: PlayerInput, password: string): Promise<Player> {
  const c = clean(input);
  if (!goodPassword(password)) throw new DbError("Please choose a password of at least 10 characters.");
  await assertUnique(c.email, c.phone);
  const row = await one<Row>(
    `INSERT INTO players (first_name, surname, email, phone, phone_key, date_of_birth, member_type, club, position, country, password_hash, status, source)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending','website') RETURNING *`,
    [...values(c), await hashPassword(password)],
  );
  return pub(row!);
}

const findByLogin = (login: string) => {
  const l = login.trim().toLowerCase();
  return l.includes("@")
    ? one<Row>("SELECT * FROM players WHERE lower(email) = $1", [l])
    : phoneKey(l).length >= 9
      ? one<Row>("SELECT * FROM players WHERE phone_key = $1", [phoneKey(l)])
      : Promise.resolve(null);
};

export async function playerLogin(login: string, password: string): Promise<Player> {
  const fail = new DbError("That email or phone number and password don't match a player account.", 401);
  const row = await findByLogin(login);
  if (!row || !row.password_hash) {
    await fakeVerify(password);
    if (row && !row.password_hash) throw new DbError("Your account has no password yet. Use “Forgot your password?” or ask PFAG for a temporary one.", 401);
    throw fail;
  }
  if (row.locked_until && new Date(row.locked_until + "Z") > new Date()) throw new DbError("Too many attempts. Please wait 15 minutes and try again.", 423);
  if (!(await verifyPassword(password, row.password_hash))) {
    const failed = row.failed_logins + 1;
    await q(
      `UPDATE players SET failed_logins = $1, locked_until = CASE WHEN $2 THEN (now() at time zone 'utc') + interval '15 minutes' ELSE NULL END WHERE id = $3`,
      [failed >= 5 ? 0 : failed, failed >= 5, row.id],
    );
    throw fail;
  }
  if (row.status === "suspended") throw new DbError("This account is switched off. Please contact PFAG.", 403);
  const now = await one<Row>("UPDATE players SET failed_logins = 0, locked_until = NULL, last_login = (now() at time zone 'utc') WHERE id = $1 RETURNING *", [row.id]);
  return pub(now!);
}

export async function getPlayerById(id: number): Promise<Player | null> {
  const row = await one<Row>("SELECT * FROM players WHERE id = $1", [id]);
  return row ? pub(row) : null;
}

/** What a signed-in player may change about themselves. Name and date of birth stay with the team. */
export async function updateOwnProfile(id: number, input: { email: string; phone: string; club: string; position: string; country: string }): Promise<Player> {
  const me = await one<Row>("SELECT * FROM players WHERE id = $1", [id]);
  if (!me) throw new DbError("No such account", 404);
  const c = clean({ firstName: me.first_name, surname: me.surname, dob: me.date_of_birth ?? "", memberType: me.member_type ?? "", ...input });
  await assertUnique(c.email, c.phone, id);
  const row = await one<Row>(
    `UPDATE players SET email = $1, phone = $2, phone_key = $3, club = $4, position = $5, country = $6, updated_at = (now() at time zone 'utc')
     WHERE id = $7 RETURNING *`,
    [c.email || null, c.phone || null, c.phone ? phoneKey(c.phone) : null, c.club || null, c.position || null, c.country || null, id],
  );
  return pub(row!);
}

export async function changePlayerPassword(id: number, current: string, next: string): Promise<Player> {
  const row = await one<Row>("SELECT * FROM players WHERE id = $1", [id]);
  if (!row || row.status === "suspended") throw new DbError("No such account", 404);
  if (!(await verifyPassword(current, row.password_hash))) throw new DbError("Your current password is not right.", 401);
  if (!goodPassword(next)) throw new DbError("Passwords need at least 10 characters.");
  const out = await one<Row>(
    "UPDATE players SET password_hash = $1, must_change = FALSE, session_version = session_version + 1 WHERE id = $2 RETURNING *",
    [await hashPassword(next), id],
  );
  return pub(out!);
}

const tokenHash = (t: string) => createHash("sha256").update(t).digest("hex");

/**
 * Emails a one-hour reset link if the login matches a player with an email address.
 * Always answers the same way, so it can't be used to find out who is registered.
 */
export async function requestPasswordReset(login: string, siteUrl: string): Promise<void> {
  if (!mailEnabled) throw new DbError("Password emails aren't switched on yet. Please call or email PFAG for a temporary password.", 503);
  const row = await findByLogin(login);
  if (!row || !row.email || row.status === "suspended") return;
  const token = randomBytes(32).toString("base64url");
  await q("DELETE FROM player_resets WHERE player_id = $1 OR expires_at < (now() at time zone 'utc')", [row.id]);
  await q("INSERT INTO player_resets (token_hash, player_id, expires_at) VALUES ($1, $2, (now() at time zone 'utc') + interval '1 hour')", [tokenHash(token), row.id]);
  const link = `${siteUrl.replace(/\/$/, "")}/players/reset?token=${token}`;
  await sendMail(
    row.email,
    "Reset your PFAG player password",
    `Hello ${row.first_name},\n\nSomeone (hopefully you) asked to reset the password for your PFAG player account.\n\nOpen this link within one hour to choose a new password:\n${link}\n\nIf you didn't ask for this, you can ignore this email.\n\nPFAG, Professional Footballers' Association of Ghana`,
  );
}

export async function resetPassword(token: string, password: string): Promise<Player> {
  if (!goodPassword(password)) throw new DbError("Passwords need at least 10 characters.");
  return tx(async (c) => {
    const r = await c.query<{ player_id: number }>(
      "UPDATE player_resets SET used = TRUE WHERE token_hash = $1 AND NOT used AND expires_at > (now() at time zone 'utc') RETURNING player_id",
      [tokenHash(token)],
    );
    if (!r.rows[0]) throw new DbError("That reset link has expired or was already used. Please ask for a new one.", 400);
    const out = await c.query<Row>(
      `UPDATE players SET password_hash = $1, must_change = FALSE, failed_logins = 0, locked_until = NULL, session_version = session_version + 1
       WHERE id = $2 AND status <> 'suspended' RETURNING *`,
      [await hashPassword(password), r.rows[0].player_id],
    );
    if (!out.rows[0]) throw new DbError("This account is switched off. Please contact PFAG.", 403);
    return pub(out.rows[0]);
  });
}

/* ---------------------------------------------------------------- */
/* For the membership team in the staff area                        */
/* ---------------------------------------------------------------- */

export async function listPlayers(status: string, search: string, page = 1, perPage = 50) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (status && status !== "all") {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    const n = params.length;
    where.push(`(first_name || ' ' || surname ILIKE $${n} OR email ILIKE $${n} OR phone ILIKE $${n} OR club ILIKE $${n} OR 'PFAG-' || lpad(id::text, 5, '0') ILIKE $${n})`);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = Number((await one<{ n: number }>(`SELECT COUNT(*) AS n FROM players ${w}`, params))?.n ?? 0);
  params.push(perPage, (Math.max(1, page) - 1) * perPage);
  const rows = await q<Row>(
    `SELECT * FROM players ${w} ORDER BY (status = 'pending') DESC, created_at DESC, id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { players: rows.map(pub), total };
}

export async function allPlayers(ids: number[] = []): Promise<Player[]> {
  const rows = ids.length
    ? await q<Row>("SELECT * FROM players WHERE id = ANY($1::int[]) ORDER BY surname, first_name", [ids])
    : await q<Row>("SELECT * FROM players ORDER BY surname, first_name");
  return rows.map(pub);
}

/** Staff create or edit a player. Returns the temporary password when one was set. */
export async function staffSavePlayer(
  id: number,
  input: PlayerInput & { status: string; notes: string; setPassword: boolean },
  staffName: string,
): Promise<{ player: Player; password?: string }> {
  const c = clean(input);
  const status = (["pending", "active", "suspended"].includes(input.status) ? input.status : "active") as PlayerStatus;
  const notes = input.notes.trim().slice(0, 2000) || null;
  await assertUnique(c.email, c.phone, id);
  const password = input.setPassword || id === 0 ? tempPassword() : undefined;
  if (id === 0) {
    const row = await one<Row>(
      `INSERT INTO players (first_name, surname, email, phone, phone_key, date_of_birth, member_type, club, position, country,
         password_hash, must_change, status, notes, source, approved_at, approved_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,TRUE,$12::text,$13,'staff',
         CASE WHEN $12::text = 'active' THEN (now() at time zone 'utc') END, CASE WHEN $12::text = 'active' THEN $14::text END) RETURNING *`,
      [...values(c), await hashPassword(password!), status, notes, staffName],
    );
    return { player: pub(row!), password };
  }
  const before = await one<Row>("SELECT * FROM players WHERE id = $1", [id]);
  if (!before) throw new DbError("No such player", 404);
  const signOut = status !== before.status && status === "suspended";
  await q(
    `UPDATE players SET first_name = $1, surname = $2, email = $3, phone = $4, phone_key = $5, date_of_birth = $6, member_type = $7,
       club = $8, position = $9, country = $10, status = $11::text, notes = $12, updated_at = (now() at time zone 'utc'),
       approved_at = CASE WHEN $11::text = 'active' AND status <> 'active' THEN (now() at time zone 'utc') ELSE approved_at END,
       approved_by = CASE WHEN $11::text = 'active' AND status <> 'active' THEN $13::text ELSE approved_by END,
       session_version = session_version + $14
     WHERE id = $15`,
    [...values(c), status, notes, staffName, signOut ? 1 : 0, id],
  );
  if (password) {
    await q(
      "UPDATE players SET password_hash = $1, must_change = TRUE, failed_logins = 0, locked_until = NULL, session_version = session_version + 1 WHERE id = $2",
      [await hashPassword(password), id],
    );
  }
  if (before.status === "pending" && status === "active") await notifyApproved(before);
  return { player: (await getPlayerById(id))!, password };
}

export async function setPlayersStatus(ids: number[], status: string, staffName: string): Promise<number> {
  if (!["pending", "active", "suspended"].includes(status)) throw new DbError("Unknown status");
  const approving = await q<Row>("SELECT * FROM players WHERE id = ANY($1::int[]) AND status = 'pending'", [ids]);
  const rows = await q(
    `UPDATE players SET status = $1::text, updated_at = (now() at time zone 'utc'),
       approved_at = CASE WHEN $1::text = 'active' AND status <> 'active' THEN (now() at time zone 'utc') ELSE approved_at END,
       approved_by = CASE WHEN $1::text = 'active' AND status <> 'active' THEN $2::text ELSE approved_by END,
       session_version = session_version + CASE WHEN $1::text = 'suspended' AND status <> 'suspended' THEN 1 ELSE 0 END
     WHERE id = ANY($3::int[]) RETURNING id`,
    [status, staffName, ids],
  );
  if (status === "active") for (const r of approving) await notifyApproved(r);
  return rows.length;
}

async function notifyApproved(r: Row) {
  if (!r.email || !mailEnabled) return;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://pfag.com.gh";
  await sendMail(
    r.email,
    "Your PFAG player account is approved",
    `Hello ${r.first_name},\n\nThe PFAG membership team has approved your player account. Your membership number is ${membershipNo(r.id)}.\n\nSign in at ${site.replace(/\/$/, "")}/players/login to see your membership card and keep your details up to date.\n\nPFAG, Professional Footballers' Association of Ghana`,
  );
}

/** Turns a membership application into an active player account, with a temporary password. */
export async function playerFromApplication(appId: number, staffName: string): Promise<{ player: Player; password: string }> {
  const a = await one<Record<string, string | null>>("SELECT * FROM applications WHERE id = $1", [appId]);
  if (!a) throw new DbError("No such application", 404);
  if (a.player_id) throw new DbError("This application already has a player account.", 409);
  const [first, ...rest] = String(a.name ?? "").trim().split(/\s+/);
  const { player, password } = await staffSavePlayer(
    0,
    {
      firstName: a.first_name || first || "",
      surname: a.surname || rest.join(" ") || "-",
      email: a.email ?? "",
      phone: a.phone ?? "",
      dob: a.date_of_birth ?? "",
      memberType: a.member_type ?? "",
      club: a.club ?? "",
      position: a.position ?? "",
      country: a.country ?? "",
      status: "active",
      notes: `From membership application ${appId}`,
      setPassword: true,
    },
    staffName,
  );
  await q("UPDATE players SET application_id = $1, source = 'application' WHERE id = $2", [appId, player.id]);
  await q("UPDATE applications SET player_id = $1, status = 'approved' WHERE id = $2", [player.id, appId]);
  return { player: { ...player, applicationId: appId }, password: password! };
}

/**
 * Adds players from a spreadsheet (CSV). Rows whose email or phone is already registered are
 * skipped. Imported players have no password: they use "Forgot your password?" (if they have an
 * email) or the team gives them a temporary one.
 */
export async function importPlayers(csv: string, status: PlayerStatus, staffName: string): Promise<{ added: number; skipped: string[] }> {
  const rows = parseCsv(csv);
  if (rows.length < 2) throw new DbError("The file has no rows under the header.");
  const head = rows[0].map((h) => h.toLowerCase().replace(/[^a-z]/g, ""));
  const col = (...names: string[]) => head.findIndex((h) => names.includes(h));
  const idx = {
    firstName: col("firstname", "first", "givenname", "othernames"),
    surname: col("surname", "lastname", "familyname"),
    name: col("name", "fullname"),
    email: col("email", "emailaddress"),
    phone: col("phone", "mobile", "phonenumber", "telephone", "contact"),
    dob: col("dateofbirth", "dob", "birthdate"),
    memberType: col("category", "membertype", "membershipcategory", "type"),
    club: col("club", "currentclub", "team"),
    position: col("position"),
    country: col("country"),
  };
  if (idx.firstName < 0 && idx.name < 0) throw new DbError("The first row needs a “First name” (and “Surname”) or a “Name” column.");
  let added = 0;
  const skipped: string[] = [];
  for (const [n, r] of rows.slice(1).entries()) {
    const get = (i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
    if (r.every((x) => !x.trim())) continue;
    let firstName = get(idx.firstName);
    let surname = get(idx.surname);
    if (!firstName && get(idx.name)) [firstName, surname] = splitName(get(idx.name));
    const dob = toIsoDate(get(idx.dob));
    try {
      const c = clean({ firstName, surname: surname || "-", email: get(idx.email), phone: get(idx.phone), dob, memberType: get(idx.memberType), club: get(idx.club), position: get(idx.position), country: get(idx.country) });
      await assertUnique(c.email, c.phone);
      await q(
        `INSERT INTO players (first_name, surname, email, phone, phone_key, date_of_birth, member_type, club, position, country,
           password_hash, status, source, approved_at, approved_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'',$11::text,'import', CASE WHEN $11::text = 'active' THEN (now() at time zone 'utc') END, $12)`,
        [...values(c), status, staffName],
      );
      added++;
    } catch (e) {
      skipped.push(`Row ${n + 2}${firstName ? ` (${firstName} ${surname})` : ""}: ${(e as Error).message}`);
    }
  }
  return { added, skipped };
}

function splitName(full: string): [string, string] {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? [parts.slice(0, -1).join(" "), parts[parts.length - 1]] : [parts[0] ?? "", ""];
}

/** Accepts 2001-05-31, 31/05/2001 or 31-05-2001. */
function toIsoDate(s: string): string {
  if (!s) return "";
  if (isDate(s)) return s;
  const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
}

function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, "");
  const sep = (t.split(/\r?\n/)[0].match(/;/g)?.length ?? 0) > (t.split(/\r?\n/)[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const out: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quoted) {
      if (ch === '"' && t[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      row.push(cell);
      out.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    out.push(row);
  }
  return out;
}
