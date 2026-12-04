"use client";

import { useEffect, useRef, useState } from "react";

// First-page pictures are drawn once per visit and reused.
const cache = new Map<string, Promise<string | null>>();

function localSrc(url: string) {
  return url.includes("/wp-content/uploads/") && !url.startsWith(location.origin) ? `/wp-uploads/${url.split("/wp-content/uploads/")[1]}` : url;
}

function firstPage(url: string): Promise<string | null> {
  if (!cache.has(url)) {
    cache.set(
      url,
      (async () => {
        try {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
          const doc = await pdfjs.getDocument({ url: localSrc(url), disableAutoFetch: true }).promise;
          const page = await doc.getPage(1);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: 900 / base.width });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvas, viewport }).promise;
          const img = canvas.toDataURL("image/jpeg", 0.85);
          return img;
        } catch {
          return null;
        }
      })(),
    );
  }
  return cache.get(url)!;
}

export default function PdfCover({ url, alt, fallback }: { url?: string; alt: string; fallback: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<string | null | undefined>(url ? undefined : null);
  useEffect(() => {
    if (!url || !box.current) return;
    let live = true;
    const io = new IntersectionObserver(
      (e) => {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        firstPage(url).then((src) => live && setImg(src));
      },
      { rootMargin: "400px" },
    );
    io.observe(box.current);
    return () => {
      live = false;
      io.disconnect();
    };
  }, [url]);
  return (
    <div ref={box} className={`pdfcover${img === undefined ? " loading" : ""}`}>
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt={alt} />
      ) : (
        fallback
      )}
    </div>
  );
}
