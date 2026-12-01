"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Photo = { full: string; thumb: string; caption?: string };
type Month = { year: number; month: number; photos: Photo[] };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Photos grouped by year (tabs) and month (sections), with a full-screen viewer. */
export default function PhotoArchive({ months }: { months: Month[] }) {
  const years = useMemo(() => [...new Set(months.map((m) => m.year))], [months]);
  const [year, setYear] = useState(years[0]);
  const shown = months.filter((m) => m.year === year);
  const flat = useMemo(() => shown.flatMap((m) => m.photos.map((p) => ({ ...p, label: `${MONTHS[m.month - 1]} ${m.year}` }))), [shown]);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const fromHash = () => {
      const y = Number(window.location.hash.replace("#photos-", ""));
      if (years.includes(y)) setYear(y);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [years]);

  const move = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + flat.length) % flat.length)), [flat.length]);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [open, move]);

  if (!months.length) return null;
  let start = 0;
  let tx = 0;
  const current = open !== null ? flat[open] : null;

  return (
    <div className="archive">
      <div className="filters years" role="tablist" aria-label="Year">
        {years.map((y) => (
          <button
            key={y}
            role="tab"
            className="chip"
            aria-pressed={y === year}
            aria-selected={y === year}
            onClick={() => {
              setYear(y);
              history.replaceState(null, "", `#photos-${y}`);
            }}
          >
            {y}
            <small>{months.filter((m) => m.year === y).reduce((n, m) => n + m.photos.length, 0)}</small>
          </button>
        ))}
      </div>
      {shown.map((m) => {
        const offset = start;
        start += m.photos.length;
        return (
          <section key={`${m.year}-${m.month}`} className="month" aria-label={`${MONTHS[m.month - 1]} ${m.year}`}>
            <h3>
              {MONTHS[m.month - 1]} {m.year} <span>{m.photos.length} photo{m.photos.length === 1 ? "" : "s"}</span>
            </h3>
            <div className="photos">
              {m.photos.map((p, i) => (
                <a
                  key={p.full}
                  href={p.full}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpen(offset + i);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.thumb} alt={p.caption ?? `PFAG, ${MONTHS[m.month - 1]} ${m.year}`} loading="lazy" />
                </a>
              ))}
            </div>
          </section>
        );
      })}
      {current && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          onClick={(e) => e.target === e.currentTarget && setOpen(null)}
          onTouchStart={(e) => (tx = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const d = e.changedTouches[0].clientX - tx;
            if (Math.abs(d) > 40) move(d < 0 ? 1 : -1);
          }}
        >
          <div className="lb-bar">
            <span>
              {current.label} · {open! + 1} of {flat.length}
            </span>
            <button className="btn pri fullbtn" onClick={() => setOpen(null)} aria-label="Close photo viewer">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              Close
            </button>
          </div>
          <button className="turn prev" onClick={() => move(-1)} aria-label="Previous photo">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={current.full} src={current.full} alt={current.caption ?? current.label} />
          <button className="turn next" onClick={() => move(1)} aria-label="Next photo">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          {current.caption && <p className="lb-cap">{current.caption}</p>}
        </div>
      )}
    </div>
  );
}
