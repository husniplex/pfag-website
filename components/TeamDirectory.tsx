"use client";

import { useEffect, useState } from "react";

type Person = { name: string; role?: string; photo?: string; bio: string[] };
type Team = { name: string; people: Person[] };

const TINTS = ["var(--pitch)", "var(--red)", "#0d1a12", "#b8860b"];
const initials = (n: string) => n.replace(/^(Mr|Ms|Mrs|Dr)\.?\s+/i, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** "Meet the team": departments that open into a grid of staff cards; a card opens the person's profile. */
export default function TeamDirectory({ teams }: { teams: Team[] }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const [person, setPerson] = useState<Person | null>(null);

  useEffect(() => {
    if (!person) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPerson(null);
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [person]);

  const toggle = (i: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  return (
    <div className="team-dir">
      <div className="td-head">
        <h2>Departments</h2>
        <span aria-hidden="true" />
        <button className="btn" onClick={() => setOpen(open.size === teams.length ? new Set() : new Set(teams.map((_, i) => i)))}>
          {open.size === teams.length ? "Close all" : "Open all"}
        </button>
      </div>
      {teams.map((t, i) => (
        <section key={t.name} className={`dept${open.has(i) ? " open" : ""}`}>
          <h3>
            <button aria-expanded={open.has(i)} aria-controls={`dept-${i}`} onClick={() => toggle(i)}>
              <span>{t.name}</span>
              <small>{t.people.length} {t.people.length === 1 ? "person" : "people"}</small>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </button>
          </h3>
          {open.has(i) && (
            <div className="staff-grid" id={`dept-${i}`}>
              {t.people.map((p, j) => {
                const Card = p.bio.length ? "button" : "div";
                return (
                <Card
                  key={p.name}
                  className={`staff-card${p.bio.length ? "" : " static"}`}
                  {...(p.bio.length ? { onClick: () => setPerson(p), "aria-label": `${p.name}${p.role ? `, ${p.role}` : ""}. Read profile` } : {})}
                >
                  <span className="staff-photo" style={{ ["--tint" as string]: TINTS[(i + j) % TINTS.length] }}>
                    {p.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.photo} alt="" loading="lazy" />
                    ) : (
                      <b aria-hidden="true">{initials(p.name)}</b>
                    )}
                  </span>
                  <span className="staff-name">{p.name}</span>
                  {p.role && <span className="staff-role">{p.role}</span>}
                  {p.bio.length > 0 && <span className="staff-more">Read profile</span>}
                </Card>
                );
              })}
            </div>
          )}
        </section>
      ))}
      {person && (
        <div className="profile-modal" role="dialog" aria-modal="true" aria-label={person.name} onClick={(e) => e.target === e.currentTarget && setPerson(null)}>
          <div className="pm-card">
            <button className="pm-close" onClick={() => setPerson(null)} aria-label="Close profile">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
            <h3>{person.name}</h3>
            {person.role && <p className="staff-role">{person.role}</p>}
            {person.bio.map((b, k) => <p key={k}>{b}</p>)}
          </div>
        </div>
      )}
    </div>
  );
}
