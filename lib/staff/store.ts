import "server-only";
import { DbError, isEmail, one, q } from "@/lib/db";
import { fakeVerify, goodPassword, hashPassword, verifyPassword } from "@/lib/passwords";
import type { Role, StaffUser } from "./auth";

/** Staff accounts in the website's database. Passwords are hashed with scrypt and never leave the server. */

const ROLES: Role[] = ["admin", "content", "membership"];

type Row = {
  id: number; email: string; name: string; roles: string[]; active: boolean; must_change: boolean;
  session_version: number; password_hash: string; failed_logins: number; locked_until: string | null;
  last_login: string | null; created_at: string;
};

const pub = (r: Row): StaffUser => ({
  id: r.id,
  email: r.email,
  name: r.name,
  roles: r.roles.filter((x): x is Role => ROLES.includes(x as Role)),
  active: r.active,
  mustChange: r.must_change,
  sessionVersion: r.session_version,
  lastLogin: r.last_login,
  createdAt: r.created_at,
});

const cleanRoles = (roles: string[]) => ROLES.filter((r) => roles.includes(r));

export async function needsSetup(): Promise<boolean> {
  const r = await one<{ n: number }>("SELECT COUNT(*) AS n FROM staff");
  return Number(r?.n ?? 0) === 0;
}

export async function setupFirstAdmin(name: string, email: string, password: string): Promise<StaffUser> {
  email = email.toLowerCase().trim();
  if (!isEmail(email) || !name.trim() || !goodPassword(password)) throw new DbError("Enter a name, a valid email and a password of at least 10 characters");
  const hash = await hashPassword(password);
  // Only inserts while the table is empty, so this can't be used twice.
  const row = await one<Row>(
    `INSERT INTO staff (email, name, roles, password_hash, must_change)
     SELECT $1, $2, '{admin}', $3, FALSE WHERE NOT EXISTS (SELECT 1 FROM staff) RETURNING *`,
    [email, name.trim().slice(0, 120), hash],
  );
  if (!row) throw new DbError("Setup is already done", 409);
  return pub(row);
}

export async function staffLogin(email: string, password: string): Promise<StaffUser> {
  const fail = new DbError("That email and password do not match an active account", 401);
  const row = await one<Row>("SELECT * FROM staff WHERE email = $1", [email.toLowerCase().trim()]);
  if (!row) {
    await fakeVerify(password);
    throw fail;
  }
  if (row.locked_until && new Date(row.locked_until + "Z") > new Date()) throw new DbError("Too many attempts. This account is locked for 15 minutes.", 423);
  if (!(await verifyPassword(password, row.password_hash))) {
    const failed = row.failed_logins + 1;
    await q(
      `UPDATE staff SET failed_logins = $1, locked_until = CASE WHEN $2 THEN (now() at time zone 'utc') + interval '15 minutes' ELSE NULL END WHERE id = $3`,
      [failed >= 5 ? 0 : failed, failed >= 5, row.id],
    );
    throw fail;
  }
  if (!row.active) throw fail;
  const now = await one<Row>("UPDATE staff SET failed_logins = 0, locked_until = NULL, last_login = (now() at time zone 'utc') WHERE id = $1 RETURNING *", [row.id]);
  return pub(now!);
}

export async function getStaffById(id: number): Promise<StaffUser | null> {
  const row = await one<Row>("SELECT * FROM staff WHERE id = $1", [id]);
  return row ? pub(row) : null;
}

export async function listStaff(): Promise<StaffUser[]> {
  return (await q<Row>("SELECT * FROM staff ORDER BY active DESC, name")).map(pub);
}

export async function saveStaff(input: { id: number; name: string; email: string; roles: string[]; active: boolean; password: string }): Promise<StaffUser> {
  const email = input.email.toLowerCase().trim();
  const name = input.name.trim().slice(0, 120);
  const roles = cleanRoles(input.roles);
  const { id, active, password } = input;
  if (!isEmail(email) || !name) throw new DbError("Enter a name and a valid email address");
  if (password && !goodPassword(password)) throw new DbError("Passwords need at least 10 characters");
  if (await one("SELECT id FROM staff WHERE email = $1 AND id <> $2", [email, id])) throw new DbError("Another account already uses that email", 409);

  if (id === 0) {
    if (!password) throw new DbError("Set a temporary password for the new account");
    const row = await one<Row>(
      "INSERT INTO staff (email, name, roles, password_hash, active, must_change) VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING *",
      [email, name, roles, await hashPassword(password), active],
    );
    return pub(row!);
  }
  const before = await one<Row>("SELECT * FROM staff WHERE id = $1", [id]);
  if (!before) throw new DbError("No such account", 404);
  // Never leave the site without an active administrator.
  const wasAdmin = before.active && before.roles.includes("admin");
  const staysAdmin = active && roles.includes("admin");
  if (wasAdmin && !staysAdmin) {
    const others = await one<{ n: number }>("SELECT COUNT(*) AS n FROM staff WHERE active AND 'admin' = ANY(roles) AND id <> $1", [id]);
    if (!Number(others?.n)) throw new DbError("Keep at least one active administrator", 409);
  }
  const changedAccess = before.roles.join(",") !== roles.join(",") || before.active !== active;
  await q("UPDATE staff SET email = $1, name = $2, roles = $3, active = $4, session_version = session_version + $5 WHERE id = $6", [
    email, name, roles, active, changedAccess ? 1 : 0, id,
  ]);
  if (password) {
    // An administrator set a new temporary password: sign the person out everywhere.
    await q(
      "UPDATE staff SET password_hash = $1, must_change = TRUE, failed_logins = 0, locked_until = NULL, session_version = session_version + 1 WHERE id = $2",
      [await hashPassword(password), id],
    );
  }
  return (await getStaffById(id))!;
}

export async function changeStaffPassword(id: number, current: string, next: string): Promise<StaffUser> {
  const row = await one<Row>("SELECT * FROM staff WHERE id = $1", [id]);
  if (!row || !row.active) throw new DbError("No such account", 404);
  if (!(await verifyPassword(current, row.password_hash))) throw new DbError("Your current password is not right", 401);
  if (!goodPassword(next)) throw new DbError("Passwords need at least 10 characters");
  const out = await one<Row>(
    "UPDATE staff SET password_hash = $1, must_change = FALSE, session_version = session_version + 1 WHERE id = $2 RETURNING *",
    [await hashPassword(next), id],
  );
  return pub(out!);
}
