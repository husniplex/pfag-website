"use client";

import { useEffect, useState } from "react";

/**
 * A file picker for the join forms: the passport picture and the filled-in membership form.
 * Phone photos are made smaller in the browser before they are sent, so the whole
 * application stays well under the 4 MB a website request may carry.
 */

export const LIMITS = {
  photo: { bytes: 1024 * 1024, px: 1000, accept: "image/jpeg,image/png,image/webp,image/heic,image/heif" },
  form: { bytes: 3 * 1024 * 1024, px: 2200, accept: "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif" },
} as const;
export type AttachKind = keyof typeof LIMITS;

const mb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${+(n / 1024 / 1024).toFixed(1)} MB`);

/** Draw a picture again at a sensible size as a JPEG. Leaves it as it is if the browser can't read it. */
async function shrink(file: File, maxPx: number): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob || (blob.size >= file.size && scale === 1 && file.type === "image/jpeg")) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** Get a picked file ready to send, or say what is wrong with it. */
export async function prepareAttachment(kind: AttachKind, file: File | null): Promise<{ file: File | null; error?: string }> {
  if (!file || !file.size) return { file: null };
  const lim = LIMITS[kind];
  const okType = kind === "photo" ? file.type.startsWith("image/") : file.type === "application/pdf" || file.type.startsWith("image/");
  if (!okType) return { file: null, error: kind === "photo" ? "The passport picture must be a photo (JPG or PNG)." : "The membership form must be a PDF or a photo of the form." };
  const out = await shrink(file, lim.px);
  if (out.size > lim.bytes) {
    return { file: null, error: kind === "photo" ? `The passport picture is too big. Please choose one under ${mb(lim.bytes)}.` : `The membership form is too big. Please send a file under ${mb(lim.bytes)}, or take a photo of the form instead.` };
  }
  if (out.type.startsWith("image/") && !["image/jpeg", "image/png", "image/webp"].includes(out.type)) {
    return { file: null, error: "This phone saves photos in a format we can't open. Please choose a JPG or PNG, or take a screenshot of it." };
  }
  return { file: out };
}

export default function AttachField({
  kind, name, id, label, help, invalid,
}: { kind: AttachKind; name: string; id: string; label: string; help?: React.ReactNode; invalid?: Record<string, unknown> }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className={`attach attach-${kind}`}>
      <label htmlFor={id}>{label}</label>
      <div className="attach-box">
        {kind === "photo" && (
          <span className="attach-thumb" aria-hidden="true">
            {preview ? <img src={preview} alt="" /> : <svg viewBox="0 0 24 24" width="34" height="34"><circle cx="12" cy="9" r="4" fill="currentColor" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="currentColor" /></svg>}
          </span>
        )}
        <div className="attach-pick">
          <input
            type="file"
            name={name}
            id={id}
            accept={LIMITS[kind].accept}
            onChange={(e) => setFile(e.currentTarget.files?.[0] ?? null)}
            {...invalid}
          />
          {file ? <span className="hint">{file.name} · {mb(file.size)}</span> : help ? <span className="hint">{help}</span> : null}
        </div>
      </div>
    </div>
  );
}
