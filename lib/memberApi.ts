import "server-only";

/**
 * Talks to the small PHP member API on PFAG's Namecheap hosting (php/member-api),
 * which reads the PFAG App's members database. Nothing about the app is changed.
 */
export const memberApiConfigured = Boolean(process.env.MEMBER_API_URL && process.env.MEMBER_API_KEY);

export async function callMemberApi<T>(action: "verify" | "apply", payload: Record<string, unknown>): Promise<T> {
  if (!memberApiConfigured) throw new Error("Member API is not configured");
  const url = new URL(process.env.MEMBER_API_URL!);
  url.searchParams.set("action", action);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-PFAG-Key": process.env.MEMBER_API_KEY! },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Member API responded ${res.status}`);
  return (await res.json()) as T;
}

export type VerifyResult = { member: boolean; firstName?: string; memberType?: string };
