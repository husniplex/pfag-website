import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPlayer } from "@/lib/players/auth";
import { playerStatusLabel } from "@/lib/players/store";
import { logout } from "./_actions";

export const metadata: Metadata = { title: { default: "Player area", template: "%s | PFAG players" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PlayersLayout({ children }: { children: React.ReactNode }) {
  const me = await getPlayer();
  return (
    <div className="staff players">
      <header className="shead">
        <Link className="logo" href={me ? "/players" : "/"} aria-label="PFAG player area">
          <Image src="/pfag-logo.png" alt="PFAG" width={381} height={152} priority />
          <span>Player area</span>
        </Link>
        <div className="who">
          {me ? (
            <>
              <span>
                {me.name}
                <small>{me.membershipNo} · {playerStatusLabel(me.status)}</small>
              </span>
              {!me.mustChange && <Link className="btn sm" href="/players/account">My details</Link>}
              <form action={logout}><button className="btn sm" type="submit">Sign out</button></form>
            </>
          ) : (
            <Link className="btn sm" href="/">Back to the website</Link>
          )}
        </div>
      </header>
      <main id="main" className="smain">{children}</main>
    </div>
  );
}
