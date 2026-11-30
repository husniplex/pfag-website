"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { youTubeId } from "@/lib/youtube";

type Props = {
  videoUrl?: string;
  youTube?: string;
  posterUrl?: string;
  headline?: string;
};

/**
 * Full-screen video hero. An uploaded MP4 plays natively; otherwise a muted,
 * looping YouTube clip sits behind the copy. Visitors who ask for reduced
 * motion get the still image, and everyone gets a pause button.
 */
export default function Hero({ videoUrl, youTube, posterUrl, headline }: Props) {
  const [motionOk, setMotionOk] = useState(false);
  const [playing, setPlaying] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const ytId = videoUrl ? null : youTubeId(youTube);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionOk(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  function toggle() {
    const next = !playing;
    setPlaying(next);
    if (video.current) {
      if (next) void video.current.play();
      else video.current.pause();
    }
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: next ? "playVideo" : "pauseVideo", args: [] }),
      "*",
    );
  }

  const hasVideo = motionOk && (videoUrl || ytId);
  const [first, ...rest] = (headline || "Your team off the pitch.").split(" ");

  return (
    <header className="hero" style={posterUrl ? { ["--poster" as string]: `url(${posterUrl})` } : undefined}>
      <div className="hero-media" aria-hidden="true">
        {hasVideo && videoUrl && (
          <video ref={video} src={videoUrl} poster={posterUrl} autoPlay muted loop playsInline preload="metadata" />
        )}
        {hasVideo && ytId && (
          <iframe
            ref={frame}
            tabIndex={-1}
            title="PFAG background video"
            src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&disablekb=1&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&enablejsapi=1`}
            allow="autoplay; encrypted-media"
          />
        )}
      </div>
      <div className="hero-shade" aria-hidden="true" />
      <div className="copy">
        <p className="kicker"><span className="live" /> Professional Footballers&apos; Association of Ghana</p>
        <div className="hero-row">
          <div className="hero-main">
            <h1>
              {first} <b>{rest.join(" ")}</b>
            </h1>
            <div className="cta">
              <Link className="btn pri" href="/membership#join">Become a member</Link>
              <Link className="btn ghost" href="/ask">Ask PFAG a question</Link>
            </div>
          </div>
          <p className="lede">
            Supporting, protecting and empowering every professional footballer: in the Ghana Premier League, the
            Women&apos;s Premier League, Ghanaians playing abroad, and the legends who came before them.
          </p>
        </div>
      </div>
      {hasVideo && (
        <button className="hero-pause" onClick={toggle} aria-label={playing ? "Pause background video" : "Play background video"}>
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          )}
        </button>
      )}
      <div className="hero-stripe" aria-hidden="true"><i /><i /><i /></div>
    </header>
  );
}
