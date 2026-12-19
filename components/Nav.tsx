"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Item = { href: string; label: string; sub?: { href: string; label: string }[] };

const LINKS: Item[] = [
  { href: "/", label: "Home" },
  {
    href: "/about",
    label: "About",
    sub: [
      { href: "/about", label: "About PFAG" },
      { href: "/about/history", label: "History of PFAG" },
      { href: "/about/values", label: "Values of PFAG" },
      { href: "/about/board-of-directors", label: "Board of Directors" },
      { href: "/about/organisational-chart", label: "Organisational chart" },
      { href: "/about/legends", label: "PFAG Legends" },
      { href: "/about/ten-reasons-to-join", label: "Ten reasons to join" },
      { href: "/about#programs", label: "Programs" },
    ],
  },
  {
    href: "/membership",
    label: "Membership",
    sub: [
      { href: "/membership#join", label: "Membership form" },
      { href: "/about/ten-reasons-to-join", label: "Ten reasons to join" },
      { href: "/ask", label: "Ask about membership" },
      { href: "/contact", label: "Contact the membership team" },
      { href: "/players/login", label: "Player login" },
      { href: "/players/register", label: "Register as a player" },
    ],
  },
  { href: "/news", label: "News" },
  {
    href: "/newsletters",
    label: "Resources",
    sub: [
      { href: "/newsletters", label: "Newsletters" },
      { href: "/reports", label: "Reports" },
      { href: "/forms", label: "Forms" },
    ],
  },
  { href: "/events", label: "Events" },
  {
    href: "/media",
    label: "Media",
    sub: [
      { href: "/media", label: "Videos" },
      { href: "/media#photos", label: "Photo gallery" },
    ],
  },
  { href: "/ask", label: "Ask PFAG" },
];

const Chevron = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
);

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<string | null>(null);
  const path = usePathname();
  useEffect(() => {
    setOpen(false);
    setSub(null);
  }, [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setSub(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const close = () => {
    setOpen(false);
    setSub(null);
  };
  const current = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

  return (
    <nav>
      <div className="nav">
        <Link className="logo" href="/" aria-label="PFAG home">
          <Image src="/pfag-logo.png" alt="PFAG, Professional Footballers Association of Ghana" width={381} height={152} priority />
        </Link>
        <ul className={`links${open ? " open" : ""}`} id="links">
          {LINKS.map((l) =>
            l.sub ? (
              <li key={l.href} className={`has-sub${sub === l.href ? " show" : ""}`} onMouseLeave={() => setSub((s) => (s === l.href ? null : s))}>
                <div className="top">
                  <Link href={l.href} aria-current={current(l.href) || l.sub.some((x) => !x.href.includes("#") && current(x.href)) ? "page" : undefined} onClick={close} onMouseEnter={() => setSub(l.href)}>
                    {l.label}
                  </Link>
                  <button
                    className="sub-toggle"
                    aria-expanded={sub === l.href}
                    aria-controls={`sub-${l.label}`}
                    aria-label={`${l.label} menu`}
                    onClick={() => setSub((s) => (s === l.href ? null : l.href))}
                  >
                    <Chevron />
                  </button>
                </div>
                <ul className="submenu" id={`sub-${l.label}`}>
                  {l.sub.map((s) => (
                    <li key={s.href + s.label}>
                      <Link href={s.href} onClick={close}>{s.label}</Link>
                    </li>
                  ))}
                </ul>
              </li>
            ) : (
              <li key={l.href}>
                <Link href={l.href} aria-current={current(l.href) ? "page" : undefined} onClick={close}>
                  {l.label}
                </Link>
              </li>
            ),
          )}
        </ul>
        <button className="btn menu" aria-expanded={open} aria-controls="links" onClick={() => setOpen((o) => !o)}>
          Menu
        </button>
        <Link className="btn pri join" href="/membership#join">Join PFAG</Link>
      </div>
    </nav>
  );
}
