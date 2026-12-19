import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

/** Password hashing with scrypt (built into Node, no extra service). Stored as scrypt$N$r$p$salt$hash. */
const N = 16384;
const R = 8;
const P = 1;
const LEN = 64;

function scrypt(password: string, salt: Buffer, opts: ScryptOptions): Promise<Buffer> {
  return new Promise((res, rej) => scryptCb(password.normalize("NFKC"), salt, LEN, opts, (e, key) => (e ? rej(e) : res(key))));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, n, r, p, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "base64url");
  const got = await scrypt(password, Buffer.from(salt, "base64url"), { N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024 });
  return want.length === got.length && timingSafeEqual(want, got);
}

/** Spends the same time as a real check, so a missing account can't be told apart by timing. */
let dummy: Promise<string> | null = null;
export async function fakeVerify(password: string): Promise<void> {
  dummy ??= hashPassword("not-a-real-password");
  await verifyPassword(password, await dummy);
}

export const goodPassword = (p: string) => p.length >= 10 && p.length <= 200;

/** An easy-to-read temporary password, e.g. "kite-4821-rain". */
export function tempPassword(): string {
  const words = ["goal", "pitch", "kick", "boot", "star", "lion", "eagle", "drum", "gold", "kite", "rain", "sun", "team", "ball", "net"];
  const b = randomBytes(4);
  return `${words[b[0] % words.length]}-${1000 + (b.readUInt16BE(1) % 9000)}-${words[b[3] % words.length]}`;
}
