import Link from "next/link";
import { inboxCounts } from "@/lib/inbox";
import { can, requireStaff } from "@/lib/staff/auth";
import { sanityWriteConfigured } from "@/lib/staff/sanity";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const me = await requireStaff();
  const { denied } = await searchParams;
  const counts = can(me, "membership") ? await inboxCounts().catch(() => null) : null;
  const n = (v?: Record<string, number>, k = "new") => Number(v?.[k] ?? 0);
  return (
    <>
      <div className="stitle">
        <h1>Hello, {me.name.split(" ")[0]}</h1>
        <p className="lede">What would you like to do?</p>
      </div>
      {denied && <p className="err" role="alert">Your account doesn&apos;t have access to that page. Ask an administrator if you need it.</p>}
      {can(me, "content") && !sanityWriteConfigured && (
        <p className="warn">Publishing isn&apos;t connected yet. An administrator needs to add SANITY_API_WRITE_TOKEN on Vercel (see the README).</p>
      )}
      <div className="tiles">
        {can(me, "membership") && (
          <>
            <Link className="tile" href="/staff/players?status=pending">
              <b>{counts ? n(counts.players, "pending") : "–"}</b>
              <span>Player sign-ups waiting for approval</span>
            </Link>
            <Link className="tile" href="/staff/applications?status=new">
              <b>{counts ? n(counts.applications) : "–"}</b>
              <span>New membership applications</span>
            </Link>
            <Link className="tile" href="/staff/messages?status=new">
              <b>{counts ? n(counts.messages) : "–"}</b>
              <span>New messages from members and the public</span>
            </Link>
          </>
        )}
        {can(me, "content") && (
          <>
            <Link className="tile" href="/staff/news/new"><b>+</b><span>Write a news story</span></Link>
            <Link className="tile" href="/staff/photos"><b>+</b><span>Add photos</span></Link>
            <Link className="tile" href="/staff/videos"><b>+</b><span>Add a video</span></Link>
            <Link className="tile" href="/staff/resources"><b>+</b><span>Publish a newsletter, report or form</span></Link>
          </>
        )}
        {can(me, "admin") && (
          <>
            <Link className="tile" href="/staff/users"><b>+</b><span>Add or manage staff accounts</span></Link>
            <Link className="tile" href="/studio"><b>⚙</b><span>Studio: settings, pages, people, events</span></Link>
          </>
        )}
      </div>
    </>
  );
}
