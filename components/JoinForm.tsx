"use client";

import { useState } from "react";
import { CATEGORIES } from "./MembershipForm";
import AttachField, { prepareAttachment } from "./AttachField";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done"; name: string } | { kind: "error"; message: string };

export default function JoinForm({ pdfUrl }: { pdfUrl?: string }) {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data = Object.fromEntries(f.entries()) as Record<string, string>;
    const err = !data.name?.trim()
      ? "Please enter your full name."
      : !/^[+\d][\d\s-]{8,}$/.test(data.phone ?? "")
        ? "Please enter a phone number we can reach on WhatsApp."
        : data.email && !/^\S+@\S+\.\S+$/.test(data.email)
          ? "That email address looks incomplete."
          : !data.consent
            ? "Please tick the consent box so we can contact you."
            : "";
    if (err) return setState({ kind: "error", message: err });
    setState({ kind: "sending" });
    try {
      const photo = await prepareAttachment("photo", f.get("photo") as File | null);
      const form = await prepareAttachment("form", f.get("formFile") as File | null);
      const bad = photo.error || form.error;
      if (bad) return setState({ kind: "error", message: bad });
      f.delete("photo");
      f.delete("formFile");
      if (photo.file) f.set("photo", photo.file);
      if (form.file) f.set("formFile", form.file);
      f.set("action", "apply");
      const res = await fetch("/api/membership", { method: "POST", body: f });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "We couldn't send your application. Please try again or call PFAG.");
      setState({ kind: "done", name: data.name });
    } catch (e2) {
      setState({ kind: "error", message: (e2 as Error).message });
    }
  }

  if (state.kind === "done")
    return (
      <div className="ok" role="status">
        <h3>Application received</h3>
        <p style={{ marginTop: 8 }}>Thank you, {state.name}. A PFAG officer will contact you to confirm your membership.</p>
      </div>
    );

  return (
    <form id="join" noValidate onSubmit={submit}>
      <h3>Apply to join</h3>
      <p className="hint">Quick application. For the full PFAG membership form, <a href="/membership#join">open it here</a>.</p>
      <div className="row2">
        <label>Full name<input name="name" id="f-name" autoComplete="name" required /></label>
        <label>Phone (WhatsApp)<input name="phone" id="f-phone" type="tel" autoComplete="tel" placeholder="+233 24 000 0000" required /></label>
      </div>
      <label>Email<input name="email" id="f-email" type="email" autoComplete="email" /></label>
      <div className="row2">
        <label>Member type
          <select name="memberType" id="f-type">
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.value} ({c.fee})</option>)}
          </select>
        </label>
        <label>Current or last club<input name="club" id="f-club" /></label>
      </div>
      <div className="row2">
        <label>Position
          <select name="position" id="f-pos"><option>Goalkeeper</option><option>Defender</option><option>Midfielder</option><option>Forward</option></select>
        </label>
        <label>Country you play in<input name="country" id="f-country" defaultValue="Ghana" /></label>
      </div>
      <div className="attach-stack">
        <AttachField kind="photo" name="photo" id="f-photo" label="Passport picture" help="A clear photo of your face, like a passport photo." />
        <AttachField
          kind="form"
          name="formFile"
          id="f-form"
          label="Membership form"
          help={<>Your filled-in, signed form as a PDF or a photo.{pdfUrl && <> <a href={pdfUrl}>Download the form</a>.</>}</>}
        />
      </div>
      <label className="check"><input type="checkbox" name="consent" id="f-ok" /><span>I agree PFAG may contact me about my membership and store my details securely.</span></label>
      <p className="err" role="alert">{state.kind === "error" ? state.message : ""}</p>
      <button className="btn red" type="submit" disabled={state.kind === "sending"}>
        {state.kind === "sending" ? "Sending…" : "Submit application"}
      </button>
    </form>
  );
}
