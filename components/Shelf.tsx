"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import PdfCover from "@/components/PdfCover";
import type { Resource } from "@/lib/types";

export const COVER: Record<Resource["coverColor"], [string, string]> = {
  gold: ["#fcd116", "#0a0a0a"],
  red: ["#e3262f", "#ffffff"],
  green: ["#1fa35c", "#ffffff"],
  black: ["#0a2318", "#fcd116"],
};

const PER_PAGE = 6; // 2 across, 3 rows

export default function Shelf({ resources, filters = true }: { resources: Resource[]; filters?: boolean }) {
  const cats = ["All", ...Array.from(new Set(resources.map((r) => r.category)))];
  const [cat, setCat] = useState("All");
  const [page, setPage] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  // Links like /library#Newsletters open with that category selected.
  useEffect(() => {
    const fromHash = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      if (h && cats.includes(h)) setCat(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cats.join("|")]);
  useEffect(() => setPage(0), [cat]);

  const shown = resources.filter((r) => cat === "All" || r.category === cat);
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const onPage = shown.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  const go = (n: number) => {
    setPage(n);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="shelfwrap" ref={top}>
      {filters && cats.length > 2 && (
        <div className="filters">
          {cats.map((c) => (
            <button key={c} className="chip" aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
      )}
      <div className="shelf">
        {onPage.map((r) => {
          const [bg, ink] = COVER[r.coverColor] ?? COVER.gold;
          return (
            <Link className="doc" key={r.slug} href={`/library/${r.slug}`}>
              <PdfCover
                url={r.pdfUrl}
                alt={`First page of ${r.title}`}
                fallback={
                  <div className="cover" style={{ background: bg, color: ink }}>
                    <span>PFAG</span>
                    <b>{r.title}</b>
                    <span>{r.subtitle}</span>
                  </div>
                }
              />
              <span className="doc-meta">
                <b>{r.title}</b>
                <small>{r.subtitle || r.category}{r.pdfUrl ? " · PDF" : ""}</small>
              </span>
            </Link>
          );
        })}
      </div>
      {pages > 1 && (
        <div className="pager" role="navigation" aria-label="Resource pages">
          <button className="chip" disabled={page === 0} onClick={() => go(page - 1)}>Previous</button>
          {Array.from({ length: pages }, (_, n) => (
            <button key={n} className="chip" aria-pressed={n === page} aria-label={`Page ${n + 1}`} onClick={() => go(n)}>{n + 1}</button>
          ))}
          <button className="chip" disabled={page === pages - 1} onClick={() => go(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
