import "server-only";
import { DbError, q } from "@/lib/db";

/** Pieces of a large staff upload, kept for a few minutes while the browser sends the rest. */
const MAX_TOTAL = 200 * 1024 * 1024;

export async function chunkSave(upload: string, index: number, data: Buffer): Promise<void> {
  if (index > 80) throw new DbError("That file is too big.", 413);
  // Tidy up pieces of uploads that were never finished.
  if (index === 0) await q("DELETE FROM upload_chunks WHERE created_at < (now() at time zone 'utc') - interval '2 hours'");
  await q("INSERT INTO upload_chunks (upload, idx, data) VALUES ($1, $2, $3) ON CONFLICT (upload, idx) DO UPDATE SET data = EXCLUDED.data", [upload, index, data]);
}

export async function chunkRead(upload: string): Promise<Buffer> {
  const rows = await q<{ idx: number; data: Buffer }>("SELECT idx, data FROM upload_chunks WHERE upload = $1 ORDER BY idx", [upload]);
  if (!rows.length || rows.some((r, i) => r.idx !== i)) throw new DbError("Some of the upload is missing. Please try again.", 400);
  const file = Buffer.concat(rows.map((r) => r.data));
  if (file.length > MAX_TOTAL) throw new DbError("That file is too big.", 413);
  return file;
}

export async function chunkDelete(upload: string): Promise<void> {
  await q("DELETE FROM upload_chunks WHERE upload = $1", [upload]).catch(() => undefined);
}
