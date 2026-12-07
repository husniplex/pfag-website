"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Uploads photos or a PDF to the website as soon as they are chosen, and puts the
 * uploaded file ids into hidden inputs for the surrounding form.
 * Photos are resized in the browser (longest side 2400 px) so phone pictures upload fast.
 * Big PDFs go up in 3.5 MB pieces.
 */
type Item = { key: string; name: string; status: "uploading" | "done" | "error"; progress: number; assetId?: string; preview?: string; error?: string };

const CHUNK = 3_500_000;
const MAX_SIDE = 2400;

function uploadId(): string {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 3_000_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.86));
  } catch {
    return file;
  }
}

async function send(blob: Blob, name: string, kind: "image" | "file", onProgress: (p: number) => void): Promise<string> {
  const id = uploadId();
  const parts = Math.max(1, Math.ceil(blob.size / CHUNK));
  for (let i = 0; i < parts; i++) {
    const q = new URLSearchParams({ kind, name, type: blob.type, upload: id, index: String(i), last: i === parts - 1 ? "1" : "0" });
    const res = await fetch(`/api/staff/upload?${q}`, { method: "POST", body: blob.slice(i * CHUNK, (i + 1) * CHUNK) });
    const body = (await res.json().catch(() => ({}))) as { error?: string; assetId?: string };
    if (!res.ok) throw new Error(body.error || "Upload failed. Please try again.");
    onProgress((i + 1) / parts);
    if (body.assetId) return body.assetId;
  }
  throw new Error("Upload failed. Please try again.");
}

export default function Uploader({
  kind,
  name,
  multiple,
  captions,
  label,
}: {
  kind: "image" | "file";
  name: string;
  multiple?: boolean;
  captions?: boolean;
  label: string;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const update = (key: string, patch: Partial<Item>) => setItems((list) => list.map((it) => (it.key === key ? { ...it, ...patch } : it)));

  useEffect(() => {
    const form = ref.current?.closest("form");
    const clear = () => setItems([]);
    form?.addEventListener("staff-reset", clear);
    return () => form?.removeEventListener("staff-reset", clear);
  }, []);

  async function choose(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    const fresh: Item[] = list.map((f) => ({
      key: uploadId(),
      name: f.name,
      status: "uploading",
      progress: 0,
      preview: kind === "image" ? URL.createObjectURL(f) : undefined,
    }));
    setItems((cur) => (multiple ? [...cur, ...fresh] : fresh));
    // A few at a time, so a phone on mobile data isn't overwhelmed.
    let next = 0;
    const worker = async () => {
      while (next < list.length) {
        const i = next++;
        const file = list[i];
        const it = fresh[i];
        try {
          if (kind === "file" && file.type !== "application/pdf") throw new Error("Please choose a PDF file.");
          const blob = kind === "image" ? await shrink(file) : file;
          const name = kind === "image" && blob !== file ? file.name.replace(/\.\w+$/, "") + ".jpg" : file.name;
          const assetId = await send(blob, name, kind, (p) => update(it.key, { progress: p }));
          update(it.key, { status: "done", assetId, progress: 1 });
        } catch (e) {
          update(it.key, { status: "error", error: (e as Error).message });
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  const busy = items.some((i) => i.status === "uploading");
  return (
    <div className="uploader" ref={ref}>
      <label className="drop">
        <span>{label}</span>
        <input
          type="file"
          accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/gif" : "application/pdf"}
          multiple={multiple}
          onChange={(e) => {
            void choose(e.target.files);
            e.target.value = "";
          }}
        />
        <small>{kind === "image" ? (multiple ? "Choose one or more photos (JPG, PNG or WebP)" : "JPG, PNG or WebP") : "PDF, up to 100 MB"}</small>
      </label>
      {items.length > 0 && (
        <ul className={kind === "image" ? "uplist thumbs" : "uplist"}>
          {items.map((it) => (
            <li key={it.key} data-status={it.status}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {it.preview && <img src={it.preview} alt="" />}
              <span className="nm">{it.name}</span>
              {it.status === "uploading" && <progress value={it.progress} max={1} />}
              {it.status === "error" && <span className="err">{it.error}</span>}
              {it.status === "done" && <span className="okmsg">Uploaded</span>}
              {it.assetId && <input type="hidden" name={name} value={it.assetId} />}
              {it.assetId && captions && <input name="caption" placeholder="Caption (optional)" aria-label={`Caption for ${it.name}`} />}
              <button type="button" className="x" aria-label={`Remove ${it.name}`} onClick={() => setItems((l) => l.filter((x) => x.key !== it.key))}>×</button>
            </li>
          ))}
        </ul>
      )}
      {busy && <p className="hint">Uploading… please wait before publishing.</p>}
    </div>
  );
}
