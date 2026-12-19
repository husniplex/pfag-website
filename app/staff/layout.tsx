import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { can, getStaff, ROLE_LABELS } from "@/lib/staff/auth";
import { logout } from "./_actions/auth";

export const metadata: Metadata = { title: { default: "Staff area", template: "%s | PFAG staff" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const me = await getStaff();
  const links = me && !me.mustChange
    ? [
        { href: "/staff", label: "Dashboard", show: true },
        { href: "/staff/news", label: "News", show: can(me, "content") },
        { href: "/staff/photos", label: "Photos", show: can(me, "content") },
        { href: "/staff/videos", label: "Videos", show: can(me, "content") },
        { href: "/staff/resources", label: "Resources", show: can(me, "content") },
        { href: "/staff/players", label: "Players", show: can(me, "membership") },
        { href: "/staff/applications", label: "Applications", show: can(me, "membership") },
        { href: "/staff/messages", label: "Messages", show: can(me, "membership") },
        { href: "/staff/users", label: "Staff accounts", show: can(me, "admin") },
      ].filter((l) => l.show)
    : [];
  return (
    <div className="staff">
      <header className="shead">
        <Link className="logo" href={me ? "/staff" : "/"} aria-label="PFAG staff area">
          <Image src="/pfag-logo.png" alt="PFAG" width={381} height={152} priority />
          <span>Staff area</span>
        </Link>
        {me && (
          <div className="who">
            <span>
              {me.name}
              <small>{me.roles.map((r) => ROLE_LABELS[r]).join(", ")}</small>
            </span>
            <Link className="btn sm" href="/staff/account">My account</Link>
            <form action={logout}><button className="btn sm" type="submit">Sign out</button></form>
          </div>
        )}
      </header>
      {links.length > 0 && (
        <nav className="snav" aria-label="Staff">
          {links.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
          <Link href="/" className="view">View website ↗</Link>
        </nav>
      )}
      <main id="main" className="smain">{children}</main>
    </div>
  );
}
