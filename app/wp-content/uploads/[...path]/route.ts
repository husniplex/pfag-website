import { redirectOldFile } from "@/lib/wpFiles";

/** Old WordPress file links: the files now live in Sanity. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return redirectOldFile((await params).path);
}
