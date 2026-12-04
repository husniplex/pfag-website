"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Resource } from "@/lib/types";

export const COVER: Record<Resource["coverColor"], [string, string]> = {
  gold: ["#fcd116", "#0a0a0a"],
  red: ["#e3262f", "#ffffff"],
  green: ["#1fa35c", "#ffffff"],
  black: ["#0a2318", "#fcd116"],
};

export default function Shelf({ resources, filters = true }: { resources: Resource[]; filters?: boolean }) {
  const cats = ["All", ...Array.from(new Set(resources.map((r) => r.category)))];
  const [cat, setCat] = useState("All");
  // Menu links like /library#Newsletters open with that category selected.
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
  const shown = resources.filter((r) => cat === "All" || r.category === cat);
  return (
    <>
      {filters && cats.length > 2 && (
        <div className="filters" style={{ marginBottom: 20 }}>
          {cats.map((c) => (
            <button key={c} className="chip" aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
      )}
      <div className="shelf">
        {shown.map((r) => {
          const [bg, ink] = COVER[r.coverColor] ?? COVER.gold;
          return (
            <Link className="doc" key={r.slug} href={`/library/${r.slug}`}>
              <div className="cover" style={{ background: bg, color: ink }}>
                <span>PFAG</span>
                <b>{r.title}</b>
                <span>{r.subtitle}</span>
              </div>
              <small>{r.category}{r.pdfUrl ? " · PDF" : ""}</small>
            </Link>
          );
        })}
      </div>
    </>
  );
}
