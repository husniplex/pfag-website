"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chunkText, LISTEN_LANGS, type ListenLang } from "@/lib/listen";
import type { Media, Resource } from "@/lib/types";
import { COVER } from "./Shelf";

const esc = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const PLAY =
  '<svg viewBox="0 0 24 24" fill="#fcd116" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="none" stroke="#fcd116" stroke-width="1.5"/><path d="M9.5 7.5v9l7-4.5z"/></svg>';
const BLANK = '<div class="pin" style="background:#e9e4d6"></div>';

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

type Mode = "normal" | "page" | "screen";

/** A relaxed, unhurried reading pace (1 is the voice's own speed). */
const PACE = 0.9;
const PAUSE_MS = 450;

type Clip = { src: string; spoken: string };

function shownLabel(cur: number[]): string {
  const p = cur.filter((i) => i >= 0).map((i) => i + 1);
  return p.length === 2 ? `Pages ${p[0]}–${p[1]}` : `Page ${p[0] ?? 1}`;
}

/** A tenth of a second of silence, played on the Listen tap so phones allow the clips that follow. */
function silence(): string {
  const n = 800;
  const b = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o: number, t: string) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); b.setUint32(16, 16, true);
  b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 16000, true);
  b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, "data"); b.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Two-page view: the cover and the back page sit on their own, the pages in
 * between open as spreads, like a printed magazine. Phones show one page at a time.
 */
function buildViews(count: number, spread: boolean): number[][] {
  if (!count) return [];
  if (!spread || count < 3) return Array.from({ length: count }, (_, i) => [i]);
  const v: number[][] = [[0]];
  for (let i = 1; i <= count - 2; i += 2) v.push(i + 1 <= count - 2 ? [i, i + 1] : [i]);
  v.push([count - 1]);
  return v;
}

export default function Flipbook({ resource, voices = [] }: { resource: Resource; voices?: ListenLang[] }) {
  const [pages, setPages] = useState<Page[] | null>(resource.pdfUrl ? null : samplePages(resource));
  const [ratio, setRatio] = useState(0.71);
  const [progress, setProgress] = useState("Opening the book…");
  const [view, setView] = useState(0);
  const [spread, setSpread] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [lang, setLang] = useState<ListenLang>("eng");
  const [listenNote, setListenNote] = useState("");
  const [caption, setCaption] = useState("");
  const [mode, setMode] = useState<Mode>("normal");
  const [top, setTop] = useState(0);
  const busy = useRef(false);
  const reader = useRef<HTMLElement>(null);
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
  const views = useMemo(() => buildViews(count, spread), [count, spread]);
  const cur = views[view] ?? [0];
  const solo = spread && cur.length === 1;
  const pg = useCallback((i: number) => (i < 0 ? BLANK : (pages?.[i]?.html ?? BLANK)), [pages]);

  // Keep the same page in view when switching between one- and two-page reading.
  const firstPage = useRef(0);
  useEffect(() => {
    const p = firstPage.current;
    const i = views.findIndex((v) => v.includes(p));
    setView(i < 0 ? 0 : i);
  }, [views]);
  useEffect(() => {
    firstPage.current = cur[0] ?? 0;
  }, [cur]);

  // Paint the resting pages.
  useEffect(() => {
    if (!pages || busy.current) return;
    if (left.current) left.current.innerHTML = spread && !solo ? pg(cur[0]) : "";
    if (right.current) right.current.innerHTML = pg(spread && !solo ? cur[1] : cur[0]);
  }, [pages, cur, spread, solo, pg]);

  const flip = useCallback(
    (dir: 1 | -1) => {
      if (busy.current || !pages || !book.current) return;
      const to = view + dir;
      if (to < 0 || to >= views.length) return;
      const from = views[view];
      const next = views[to];
      const animate =
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches && (!spread || (from.length === 2 && next.length === 2));
      if (!animate) {
        // Cover and back page: a quick fade instead of a page turn.
        const el = book.current;
        el.classList.remove("fade");
        void el.offsetWidth;
        el.classList.add("fade");
        return setView(to);
      }
      busy.current = true;
      const leaf = document.createElement("div");
      leaf.className = "leaf";
      if (dir > 0) {
        leaf.style.left = spread ? "50%" : "0";
        leaf.style.transformOrigin = "left center";
        leaf.innerHTML = spread
          ? `<div class="face">${pg(from[1])}</div><div class="face back">${pg(next[0])}</div>`
          : `<div class="face">${pg(from[0])}</div><div class="face back">${BLANK}</div>`;
        right.current!.innerHTML = pg(spread ? next[1] : next[0]);
      } else {
        leaf.style.left = "0";
        leaf.style.transformOrigin = spread ? "right center" : "left center";
        if (spread) {
          leaf.innerHTML = `<div class="face">${pg(from[0])}</div><div class="face back">${pg(next[1])}</div>`;
          left.current!.innerHTML = pg(next[0]);
        } else {
          leaf.innerHTML = `<div class="face">${pg(next[0])}</div>`;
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
        setView(to);
      };
      leaf.addEventListener("transitionend", done, { once: true });
      setTimeout(done, 900);
    },
    [pages, spread, view, views, pg],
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

  // Full page keeps the site's menu and the breadcrumbs in view; full screen uses the
  // browser's full screen (with a page-filling fallback, since iPhones don't offer it).
  useEffect(() => {
    const sync = () => {
      if (!document.fullscreenElement) setMode((m) => (m === "screen" ? "normal" : m));
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMode("normal");
    };
    document.addEventListener("fullscreenchange", sync);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      window.removeEventListener("keydown", esc);
    };
  }, []);

  useEffect(() => {
    const measure = () => setTop(Math.max(0, document.querySelector("nav")?.getBoundingClientRect().bottom ?? 0));
    if (mode === "page") {
      window.scrollTo({ top: 0 });
      measure();
      window.addEventListener("resize", measure);
    }
    document.body.style.overflow = mode === "normal" ? "" : "hidden";
    return () => {
      window.removeEventListener("resize", measure);
      document.body.style.overflow = "";
    };
  }, [mode]);

  function open(next: Mode) {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    setMode(next);
    if (next === "screen") reader.current?.requestFullscreen?.().catch(() => undefined);
  }

  // ---- Listen: reads the open pages aloud, then turns the page and carries on. ----
  const audio = useRef<HTMLAudioElement | null>(null);
  const session = useRef(0);
  const clips = useRef(new Map<string, Promise<Clip>>());
  const langName = LISTEN_LANGS.find((l) => l.id === lang)?.label ?? "English";
  // English falls back to the device's own voice until the Ghanaian voices are switched on.
  const deviceVoice = lang === "eng" && !voices.includes("eng");

  useEffect(() => {
    const saved = localStorage.getItem("pfag-listen-lang") as ListenLang | null;
    if (saved && (saved === "eng" || voices.includes(saved))) setLang(saved);
  }, [voices]);

  const clip = useCallback(
    (text: string, l: ListenLang): Promise<Clip> => {
      const url = `/api/listen?lang=${l}&text=${encodeURIComponent(text)}`;
      let p = clips.current.get(url);
      if (!p) {
        p = fetch(url).then(async (res) => {
          if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "The voice service didn't answer.");
          const spoken = decodeURIComponent(res.headers.get("x-spoken-text") ?? "");
          return { src: URL.createObjectURL(await res.blob()), spoken };
        });
        p.catch(() => clips.current.delete(url));
        clips.current.set(url, p);
      }
      return p;
    },
    [],
  );

  const viewText = useCallback(
    (v: number) => (views[v] ?? []).map((i) => pages?.[i]?.text ?? "").filter(Boolean).join(". "),
    [views, pages],
  );

  function playClip(src: string, s: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const a = audio.current;
      if (!a || session.current !== s) return resolve();
      a.onended = () => resolve();
      a.onerror = () => reject(new Error("This clip couldn't be played."));
      a.onpause = () => session.current !== s && resolve();
      a.src = src;
      a.defaultPlaybackRate = PACE;
      a.playbackRate = PACE;
      a.preservesPitch = true;
      a.play().catch(reject);
    });
  }

  function sayOnDevice(text: string, s: number): Promise<void> {
    return new Promise((resolve) => {
      const synth = window.speechSynthesis;
      if (!synth || session.current !== s) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      const list = synth.getVoices();
      // Prefer a West African English voice where the device has one.
      u.voice =
        ["en-GH", "en-NG", "en-ZA", "en-KE", "en-GB"].map((c) => list.find((v) => v.lang.replace("_", "-") === c)).find(Boolean) ?? null;
      u.lang = u.voice?.lang ?? "en-GB";
      u.rate = PACE;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      synth.speak(u);
    });
  }

  // Each time the open pages, the language or the play state change, start reading again from the top of the open pages.
  const viewKey = cur.join(",");
  useEffect(() => {
    if (!speaking || !pages) return;
    const s = ++session.current;
    const pageLabel = shownLabel(cur);
    (async () => {
      const chunks = chunkText(viewText(view));
      try {
        if (!chunks.length) setListenNote(`Nothing to read on ${pageLabel.toLowerCase()}.`);
        for (let i = 0; i < chunks.length; i++) {
          if (session.current !== s) return;
          if (deviceVoice) {
            setListenNote(`Reading ${pageLabel.toLowerCase()} in English (this device's voice)`);
            setCaption("");
            await sayOnDevice(chunks[i], s);
            continue;
          }
          setListenNote(`Preparing ${langName}…`);
          const c = await clip(chunks[i], lang);
          // Get the next piece (or the next page's first piece) ready while this one plays.
          const next = chunks[i + 1] ?? chunkText(viewText(view + 1))[0];
          if (next) clip(next, lang).catch(() => undefined);
          if (session.current !== s) return;
          setListenNote(`Reading ${pageLabel.toLowerCase()} in ${langName}`);
          setCaption(lang === "eng" ? "" : c.spoken);
          await playClip(c.src, s);
          await wait(PAUSE_MS);
        }
        if (session.current !== s) return;
        if (view < views.length - 1) {
          await wait(PAUSE_MS);
          if (session.current === s) flip(1);
        } else {
          setSpeaking(false);
          setListenNote("Finished reading.");
          setCaption("");
        }
      } catch (err) {
        if (session.current !== s) return;
        setSpeaking(false);
        setCaption("");
        setListenNote(err instanceof Error ? err.message : "Listening stopped.");
      }
    })();
    return () => {
      session.current++;
      audio.current?.pause();
      window.speechSynthesis?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speaking, pages, viewKey, view, lang]);

  useEffect(
    () => () => {
      session.current++;
      audio.current?.pause();
      clips.current.forEach((p) => p.then((c) => URL.revokeObjectURL(c.src)).catch(() => undefined));
    },
    [],
  );

  function listen() {
    if (speaking) {
      setSpeaking(false);
      setListenNote("");
      setCaption("");
      return;
    }
    // Start the audio from the tap itself, so phones let the later clips play.
    if (!deviceVoice) {
      audio.current ??= new Audio();
      audio.current.src = silence();
      audio.current.play().catch(() => undefined);
    }
    setSpeaking(true);
  }

  function pickLang(l: ListenLang) {
    setLang(l);
    localStorage.setItem("pfag-listen-lang", l);
  }

  let tx = 0;
  const shown = cur.filter((i) => i >= 0);
  const label = !pages
    ? progress
    : shown.length === 2
      ? `Pages ${shown[0] + 1}–${shown[1] + 1} of ${count}`
      : view === 0 && count > 1
        ? `Cover · ${count} pages`
        : `Page ${shown[0] + 1} of ${count}`;

  const media: Media[] = [
    ...(resource.media ?? []),
    ...(resource.samplePages ?? []).flatMap((p) => (p.video ? [p.video] : [])),
  ].filter((m, i, a) => a.findIndex((x) => x.url === m.url) === i);

  const ICON_OPEN = <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />;

  return (
    <section
      ref={reader}
      className={`reader${mode === "screen" ? " full" : ""}${mode === "page" ? " fullpage" : ""}`}
      style={mode === "page" ? { top, ["--top" as string]: `${top}px` } : undefined}
      aria-label={`${resource.title} flipbook`}
    >
      <div className="crumbs" role="navigation" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">›</span>
        <Link href={({ Reports: "/reports", Forms: "/forms" } as Record<string, string>)[resource.category] ?? "/newsletters"}>{resource.category || "Resources"}</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{resource.title}</span>
      </div>
      <div className="mbar">
        <h3>{resource.title}{resource.subtitle ? `, ${resource.subtitle}` : ""}</h3>
        <span aria-live="polite">{label}</span>
        <div className="listen" role="group" aria-label="Listen to this document">
          <select value={lang} onChange={(e) => pickLang(e.target.value as ListenLang)} aria-label="Language to listen in">
            {LISTEN_LANGS.map((l) => {
              const ready = l.id === "eng" || voices.includes(l.id);
              return (
                <option key={l.id} value={l.id} disabled={!ready}>
                  {l.label}{ready ? "" : " (coming soon)"}
                </option>
              );
            })}
          </select>
          <button className="btn" onClick={listen} disabled={!pages} aria-pressed={speaking}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {speaking ? <rect x="7" y="7" width="10" height="10" rx="1" /> : <path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11" />}
            </svg>
            {speaking ? "Stop" : "Listen"}
          </button>
        </div>
        {resource.pdfUrl && <a className="btn" href={`${resource.pdfUrl}?dl=`}>Download PDF</a>}
        {mode === "normal" ? (
          <>
            <button className="btn fullbtn" onClick={() => open("page")}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{ICON_OPEN}</svg>
              Full page
            </button>
            <button className="btn pri fullbtn" onClick={() => open("screen")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 10V8h2M16 10V8h-2M8 14v2h2M16 14v2h-2" /></svg>
              Full screen
            </button>
          </>
        ) : (
          <button className="btn pri fullbtn closebtn" onClick={() => open("normal")} aria-label="Close full page">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            Close
          </button>
        )}
      </div>
      {(listenNote || caption) && (
        <div className="listening" aria-live="polite">
          {listenNote && <span>{listenNote}</span>}
          {caption && <p lang={lang === "twi" ? "tw" : lang}>{caption}</p>}
        </div>
      )}
      <div className="stage">
        <button className="turn prev" onClick={() => flip(-1)} disabled={!pages || view === 0} aria-label="Previous page">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button className="turn next" onClick={() => flip(1)} disabled={!pages || view >= views.length - 1} aria-label="Next page">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <div
          className={`book${spread ? "" : " single"}${solo ? " solo" : ""}`}
          ref={book}
          style={{ ["--ar" as string]: String(ratio * 2), ["--ar1" as string]: String(ratio) }}
          onTouchStart={(e) => (tx = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const d = e.changedTouches[0].clientX - tx;
            if (Math.abs(d) > 40) flip(d < 0 ? 1 : -1);
          }}
        >
          <div className="pg L" ref={left} style={{ display: spread && !solo ? "" : "none" }} />
          <div className="pg R" ref={right}>
            {!pages && <div className="loading">{progress}</div>}
          </div>
        </div>
      </div>
      <div className="mfoot">
        <button className="btn" onClick={() => flip(-1)} disabled={!pages || view === 0}>Previous</button>
        <button className="btn pri" onClick={() => flip(1)} disabled={!pages || view >= views.length - 1}>Next page</button>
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
