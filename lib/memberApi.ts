import "server-only";

/**
 * Talks to the small PHP member API on PFAG's Namecheap hosting (php/member-api),
 * which reads the PFAG App's members database and keeps the website's own tables
 * (applications, messages, staff accounts). Nothing about the app is changed.
 */
export const memberApiConfigured = Boolean(process.env.MEMBER_API_URL && process.env.MEMBER_API_KEY);

export class MemberApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function apiUrl(action: string, extra: Record<string, string> = {}): URL {
  if (!memberApiConfigured) throw new MemberApiError("Member API is not configured", 503);
  const url = new URL(process.env.MEMBER_API_URL!);
  url.searchParams.set("action", action);
  for (const [k, v] of Object.entries(extra)) url.searchParams.set(k, v);
  return url;
}

export async function callMemberApi<T>(action: string, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(apiUrl(action), {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-PFAG-Key": process.env.MEMBER_API_KEY! },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new MemberApiError(body.error || `Member API responded ${res.status}`, res.status);
  return body as T;
}

/** Raw upload relay for files too big for one request to the website. */
export async function relayChunk(upload: string, index: number, data: ArrayBuffer): Promise<number> {
  const res = await fetch(apiUrl("upload_chunk", { upload, index: String(index) }), {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream", "X-PFAG-Key": process.env.MEMBER_API_KEY! },
    body: data,
    cache: "no-store",
    signal: AbortSignal.timeout(60000),
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string; size?: number };
  if (!res.ok) throw new MemberApiError(body.error || `Upload failed (${res.status})`, res.status);
  return body.size ?? 0;
}

export async function relayRead(upload: string): Promise<Buffer> {
  const res = await fetch(apiUrl("upload_read", { upload }), {
    method: "POST",
    headers: { "X-PFAG-Key": process.env.MEMBER_API_KEY! },
    cache: "no-store",
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) throw new MemberApiError(`Upload not found (${res.status})`, res.status);
  return Buffer.from(await res.arrayBuffer());
}

export async function relayDelete(upload: string): Promise<void> {
  await fetch(apiUrl("upload_delete", { upload }), {
    method: "POST",
    headers: { "X-PFAG-Key": process.env.MEMBER_API_KEY! },
    cache: "no-store",
  }).catch(() => undefined);
}

export type VerifyResult = { member: boolean; firstName?: string; memberType?: string };
