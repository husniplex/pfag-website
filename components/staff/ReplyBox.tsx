"use client";

import { useState } from "react";
import ActionForm from "./ActionForm";
import { reply } from "@/app/staff/_actions/inbox";

type Person = { name: string; email?: string | null; phone?: string | null };

const TEMPLATES: { label: string; subject: string; body: (first: string, me: string) => string; for: "application" | "message" | "both" }[] = [
  {
    label: "Application received",
    for: "application",
    subject: "Your PFAG membership application",
    body: (f, me) => `Dear ${f},\n\nThank you for applying to join the Professional Footballers' Association of Ghana. We have received your application and a member of the membership team will contact you shortly to confirm your details.\n\nKind regards,\n${me}\nPFAG Membership`,
  },
  {
    label: "Welcome, approved",
    for: "application",
    subject: "Welcome to PFAG",
    body: (f, me) => `Dear ${f},\n\nWelcome to the Professional Footballers' Association of Ghana. Your membership application has been approved. We will send your membership number and details of your benefits shortly.\n\nKind regards,\n${me}\nPFAG Membership`,
  },
  {
    label: "Need more information",
    for: "application",
    subject: "Your PFAG membership application",
    body: (f, me) => `Dear ${f},\n\nThank you for applying to join PFAG. To complete your application we need a little more information:\n\n- \n\nPlease reply to this message or call the PFAG office.\n\nKind regards,\n${me}\nPFAG Membership`,
  },
  {
    label: "Thanks for your message",
    for: "message",
    subject: "Your message to PFAG",
    body: (f, me) => `Dear ${f},\n\nThank you for contacting the Professional Footballers' Association of Ghana.\n\n\n\nKind regards,\n${me}\nPFAG`,
  },
];

export default function ReplyBox({ type, id, person, staffName, mailEnabled }: { type: "application" | "message"; id: number; person: Person; staffName: string; mailEnabled: boolean }) {
  const canEmail = Boolean(person.email) && mailEnabled;
  const [channel, setChannel] = useState(canEmail ? "email" : person.phone ? "whatsapp" : "note");
  const [subject, setSubject] = useState(type === "message" ? "Your message to PFAG" : "Your PFAG membership application");
  const [body, setBody] = useState("");
  const first = person.name.split(/\s+/)[0] ?? person.name;
  const channels = [
    { v: "email", label: "Email", ok: canEmail, why: !person.email ? "no email given" : "email sending not set up" },
    { v: "whatsapp", label: "WhatsApp", ok: Boolean(person.phone) },
    { v: "sms", label: "Text message", ok: Boolean(person.phone) },
    { v: "phone", label: "Log a phone call", ok: Boolean(person.phone) },
    { v: "note", label: "Team note (not sent)", ok: true },
  ];

  return (
    <ActionForm action={reply} submit={channel === "email" ? "Send email" : channel === "note" ? "Save note" : channel === "phone" ? "Log call" : "Save and open"} resetOnOk>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="phone" value={person.phone ?? ""} />
      <fieldset className="seg2">
        <legend>Reply by</legend>
        {channels.map((c) => (
          <label key={c.v} title={c.ok ? undefined : c.why}>
            <input type="radio" name="channel" value={c.v} checked={channel === c.v} disabled={!c.ok} onChange={() => setChannel(c.v)} />
            <span>{c.label}</span>
          </label>
        ))}
      </fieldset>
      <div className="templates">
        <span>Start from:</span>
        {TEMPLATES.filter((t) => t.for === type || t.for === "both").map((t) => (
          <button key={t.label} type="button" className="chip" onClick={() => { setSubject(t.subject); setBody(t.body(first, staffName)); }}>
            {t.label}
          </button>
        ))}
      </div>
      {channel === "email" && (
        <label>Subject<input name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} /></label>
      )}
      <label>
        {channel === "note" ? "Note for the team" : channel === "phone" ? "What was discussed" : "Message"}
        <textarea name="body" rows={8} value={body} onChange={(e) => setBody(e.target.value)} required />
      </label>
      {channel === "email" && <p className="hint">Sent to {person.email} from the PFAG mailbox. Replies come back to that mailbox.</p>}
      {(channel === "whatsapp" || channel === "sms") && <p className="hint">Saved here first, then opens on this device to send to {person.phone}.</p>}
    </ActionForm>
  );
}
