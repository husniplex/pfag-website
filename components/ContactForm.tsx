"use client";

import { useState } from "react";

const TOPICS = ["Membership", "Contract or wages", "Welfare and health", "Programs and events", "Media and partnerships", "Something else"];

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done"; name: string } | { kind: "error"; message: string };

export default function ContactForm() {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    const err = !data.name?.trim()
      ? "Please enter your name."
      : !data.email?.trim() && !/^[+\d][\d\s-]{8,}$/.test(data.phone ?? "")
        ? "Please give a phone number or an email so we can reply."
        : data.email && !/^\S+@\S+\.\S+$/.test(data.email)
          ? "That email address looks incomplete."
          : !data.message?.trim()
            ? "Please write your message."
            : !data.consent
              ? "Please tick the box so we can contact you about your message."
              : "";
    if (err) return setState({ kind: "error", message: err });
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "We couldn't send your message. Please try again or call PFAG.");
      setState({ kind: "done", name: data.name.split(" ")[0] });
    } catch (e2) {
      setState({ kind: "error", message: (e2 as Error).message });
    }
  }

  if (state.kind === "done")
    return (
      <div className="ok" role="status">
        <h3>Message sent</h3>
        <p style={{ marginTop: 8 }}>Thank you, {state.name}. The PFAG team will reply by phone, WhatsApp or email.</p>
      </div>
    );

  return (
    <form id="contact-form" noValidate onSubmit={submit}>
      <div className="row2">
        <label>Your name<input name="name" autoComplete="name" required /></label>
        <label>Are you a PFAG member?
          <select name="isMember" defaultValue="no"><option value="yes">Yes</option><option value="no">No, not yet</option></select>
        </label>
      </div>
      <div className="row2">
        <label>Phone (WhatsApp)<input name="phone" type="tel" autoComplete="tel" placeholder="+233 24 000 0000" /></label>
        <label>Email<input name="email" type="email" autoComplete="email" /></label>
      </div>
      <label>Topic
        <select name="topic" defaultValue="Membership">{TOPICS.map((t) => <option key={t}>{t}</option>)}</select>
      </label>
      <label>Message<textarea name="message" rows={6} maxLength={4000} required /></label>
      <label className="hp" aria-hidden>Leave empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <label className="check"><input type="checkbox" name="consent" /><span>I agree PFAG may contact me about my message and store my details securely.</span></label>
      <p className="err" role="alert">{state.kind === "error" ? state.message : ""}</p>
      <button className="btn red" type="submit" disabled={state.kind === "sending"}>{state.kind === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
