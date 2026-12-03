"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/membership", label: "Membership" },
  { href: "/news", label: "News" },
  { href: "/library", label: "Resources" },
  { href: "/events", label: "Events" },
  { href: "/media", label: "Media" },
  { href: "/ask", label: "Ask PFAG" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <nav>
      <div className="nav">
        <Link className="logo" href="/" aria-label="PFAG home">
          <Image src="/pfag-logo.png" alt="PFAG, Professional Footballers Association of Ghana" width={381} height={152} priority />
        </Link>
        <div className={`links${open ? " open" : ""}`} id="links">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </div>
        <button className="btn menu" aria-expanded={open} aria-controls="links" onClick={() => setOpen((o) => !o)}>
          Menu
        </button>
        <Link className="btn pri join" href="/membership#join">Join PFAG</Link>
      </div>
    </nav>
  );
}
