"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Media, Resource } from "@/lib/types";
import { COVER } from "./Shelf";

const esc = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const PLAY =
  '<svg viewBox="0 0 24 24" fill="#fcd116" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="none" stroke="#fcd116" stroke-width="1.5"/><path d="M9.5 7.5v9l7-4.5z"/></svg>';
const BLANK = '<div class="pin" style="background:#e9e4d6"></div>';
const INSIDE_COVER = '<div class="pin" style="background:#04140d"></div>';

type Page = { html: string; text: string };

function samplePages(r: Resource): Page[] {
  const [bg, ink] = COVER[r.coverColor] ?? COVER.gold;
  const pages: Page[] = [
    {
      html: `<div class="pin cov" style="background:${bg};color:${ink}"><span>PFAG</span><h4>${esc(r.title)}</h4><span>${esc(r.subtitle ?? "")}</span></div>`,
      text: `${r.title}. ${r.subtitle ?? ""}`,
    },
  ];
  (r.samplePages ?? []).forEach((p, i) => {
    const body = p.paragraphs.map((x) => `<p>${esc(x)}</p>`).join("");
    const vid = p.video
      ? `<a class="vid" href="${esc(p.video.url)}" target="_blank" rel="noopener">${PLAY}<span>${esc(p.video.title)}</span></a>`
      : "";
    pages.push({
      html: `<div class="pin"><h4>${esc(p.heading)}</h4>${body}${vid}<span class="no">${i + 2}</span></div>`,
      text: `${p.heading}. ${p.paragraphs.join(" ")}`,
    });
  });
  pages.push({
    html: '<div class="pin cov" style="background:#0a2318;color:#fff"><h4>pfag.com.gh</h4><span>+233 20 163 0757 · info@pfag.com.gh</span></div>',
    text: "pfag.com.gh",
  });
  return pages;
}

async function pdfPages(url: string, onProgress: (n: number, total: number) => void): Promise<{ pages: Page[]; ratio: number }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  // WordPress files are read through this site's /wp-uploads/ path, because the old server blocks cross-site reads.
  const src = url.includes("/wp-content/uploads/") && !url.startsWith(location.origin) ? `/wp-uploads/${url.split("/wp-content/uploads/")[1]}` : url;
  const doc = await pdfjs.getDocument({ url: src }).promise;
  const total = Math.min(doc.numPages, 200);
  const pages: Page[] = [];
  let ratio = 0.71;
  for (let n = 1; n <= total; n++) {
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    if (n === 1) ratio = base.width / base.height;
    const scale = Math.min(2, 1400 / base.width) * (window.devicePixelRatio > 1 ? 1 : 0.8);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const img = canvas.toDataURL("image/jpeg", 0.85);
    const content = await page.getTextContent();
    const text = content.items.map((it) => ("str" in it ? it.str : "")).join(" ");
    pages.push({ html: `<img src="${img}" alt="Page ${n}" />`, text });
    onProgress(n, total);
  }
  return { pages, ratio };
}

export default function Flipbook({ resource }: { resource: Resource }) {
  const [pages, setPages] = useState<Page[] | null>(resource.pdfUrl ? null : samplePages(resource));
  const [ratio, setRatio] = useState(0.71);
  const [progress, setProgress] = useState("Opening the book…");
  const [idx, setIdx] = useState(0);
  const [spread, setSpread] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [full, setFull] = useState(false);
  const reader = useRef<HTMLElement>(null);
  const busy = useRef(false);
  const book = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!resource.pdfUrl) return;
    let live = true;
    pdfPages(resource.pdfUrl, (n, t) => live && setProgress(`Preparing page ${n} of ${t}…`))
      .then((r) => {
        if (!live) return;
        setRatio(r.ratio);
        setPages(r.pages);
      })
      .catch(() => live && setProgress("This PDF couldn't be opened here. Use the download link below."));
    return () => {
      live = false;
    };
  }, [resource.pdfUrl]);

  useEffect(() => {
    const check = () => setSpread(window.innerWidth >= 760);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const count = pages?.length ?? 0;
  const pg = useCallback((i: number) => pages?.[i]?.html ?? BLANK, [pages]);
  const norm = useCallback((i: number) => (spread ? (i % 2 ? i + 1 : i) : i), [spread]);

  // Keep index valid when switching between one- and two-page view.
  useEffect(() => setIdx((i) => norm(i)), [norm]);

  // Paint the resting pages.
  useEffect(() => {
    if (!pages || busy.current) return;
    if (left.current) left.current.innerHTML = spread ? (idx === 0 ? INSIDE_COVER : pg(idx - 1)) : "";
    if (right.current) right.current.innerHTML = pg(idx);
  }, [pages, idx, spread, pg]);

  const flip = useCallback(
    (dir: 1 | -1) => {
      if (busy.current || !pages || !book.current) return;
      const s = spread ? 2 : 1;
      const to = idx + dir * s;
      if (to < 0 || to > count - 1 + (spread ? 1 : 0)) return;
      const target = norm(Math.max(0, Math.min(to, count - 1)));
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setIdx(target);
      busy.current = true;
      const leaf = document.createElement("div");
      leaf.className = "leaf";
      if (dir > 0) {
        leaf.style.left = spread ? "50%" : "0";
        leaf.style.transformOrigin = "left center";
        leaf.innerHTML = `<div class="face">${pg(idx)}</div><div class="face back">${spread ? pg(target - 1) : BLANK}</div>`;
        right.current!.innerHTML = pg(target);
      } else {
        leaf.style.left = "0";
        leaf.style.transformOrigin = spread ? "right center" : "left center";
        if (spread) {
          leaf.innerHTML = `<div class="face">${pg(idx - 1)}</div><div class="face back">${pg(target)}</div>`;
          left.current!.innerHTML = target === 0 ? INSIDE_COVER : pg(target - 1);
        } else {
          leaf.innerHTML = `<div class="face">${pg(target)}</div>`;
          leaf.style.transform = "rotateY(-180deg)";
        }
      }
      book.current.appendChild(leaf);
      leaf.getBoundingClientRect();
      leaf.style.transform = dir > 0 ? "rotateY(-180deg)" : spread ? "rotateY(180deg)" : "rotateY(0deg)";
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        leaf.remove();
        busy.current = false;
        setIdx(target);
      };
      leaf.addEventListener("transitionend", done, { once: true });
      setTimeout(done, 900);
    },
    [pages, spread, idx, count, norm, pg],
  );

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") flip(1);
      if (e.key === "ArrowLeft") flip(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [flip]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  // Full-screen reading: the browser's full screen where it exists, and a page-filling
  // overlay everywhere (iPhones don't allow full screen for page elements).
  useEffect(() => {
    const sync = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    document.addEventListener("fullscreenchange", sync);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      window.removeEventListener("keydown", esc);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = full ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [full]);

  function toggleFull() {
    const el = reader.current;
    if (!full) {
      setFull(true);
      el?.requestFullscreen?.().catch(() => undefined);
    } else {
      setFull(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    }
  }

  function listen() {
    try {
      const synth = window.speechSynthesis;
      if (speaking) {
        synth.cancel();
        return setSpeaking(false);
      }
      const visible = spread ? [idx - 1, idx] : [idx];
      const text = visible.map((i) => pages?.[i]?.text ?? "").filter(Boolean).join(". ");
      if (!text.trim()) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-GB";
      u.onend = () => setSpeaking(false);
      synth.cancel();
      synth.speak(u);
      setSpeaking(true);
    } catch {
      setSpeaking(false);
    }
  }

  let tx = 0;
  const label = !pages
    ? progress
    : spread
      ? idx === 0
        ? `Cover · ${count} pages`
        : `Pages ${idx}–${Math.min(idx + 1, count)} of ${count}`
      : `Page ${idx + 1} of ${count}`;

  const media: Media[] = [
    ...(resource.media ?? []),
    ...(resource.samplePages ?? []).flatMap((p) => (p.video ? [p.video] : [])),
  ].filter((m, i, a) => a.findIndex((x) => x.url === m.url) === i);

  return (
    <section ref={reader} className={`reader${full ? " full" : ""}`} aria-label={`${resource.title} flipbook`}>
      <div className="mbar">
        <h3>{resource.title}{resource.subtitle ? `, ${resource.subtitle}` : ""}</h3>
        <span aria-live="polite">{label}</span>
        <button className="btn" onClick={listen} disabled={!pages}>{speaking ? "Stop" : "Listen"}</button>
        {resource.pdfUrl && <a className="btn" href={`${resource.pdfUrl}?dl=`}>Download PDF</a>}
        <button className="btn pri fullbtn" onClick={toggleFull} aria-pressed={full}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
          </svg>
          {full ? "Exit full screen" : "Full screen"}
        </button>
      </div>
      <div className="stage">
        <button className="turn prev" onClick={() => flip(-1)} disabled={!pages || idx === 0} aria-label="Previous page">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button className="turn next" onClick={() => flip(1)} disabled={!pages || idx >= count - 1} aria-label="Next page">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <div
          className={`book${spread ? "" : " single"}`}
          ref={book}
          style={{ ["--ar" as string]: String(ratio * 2), ["--ar1" as string]: String(ratio) }}
          onTouchStart={(e) => (tx = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const d = e.changedTouches[0].clientX - tx;
            if (Math.abs(d) > 40) flip(d < 0 ? 1 : -1);
          }}
        >
          <div className="pg L" ref={left} style={{ display: spread ? "" : "none" }} />
          <div className="pg R" ref={right}>
            {!pages && <div className="loading">{progress}</div>}
          </div>
        </div>
      </div>
      <div className="mfoot">
        <button className="btn" onClick={() => flip(-1)} disabled={!pages || idx === 0}>Previous</button>
        <button className="btn pri" onClick={() => flip(1)} disabled={!pages || idx >= count - 1}>Next page</button>
      </div>
      {media.length > 0 && (
        <div className="medialist">
          {media.map((m) => (
            <a key={m.url} className="btn" href={m.url} target="_blank" rel="noopener">▶ {m.title}</a>
          ))}
        </div>
      )}
    </section>
  );
}
