"use client";

import { useState } from "react";
import AttachField, { prepareAttachment } from "./AttachField";

/** The official PFAG membership form (PFAG-Membership-Form.pdf), as a web form. */
export const CATEGORIES = [
  { value: "Expatriate Professional Player", fee: "$1000/year" },
  { value: "Retired Professional/Domestic Player", fee: "Free" },
  { value: "Premier League Player", fee: "Free" },
  { value: "Semi Professional (Division One, Two and Three Player)", fee: "Free" },
  { value: "Elite Development/Academy Player", fee: "Non-applicable" },
];

const CONDITIONS = [
  "To pay the annual membership subscription fee on time, in the amount and manner determined by the PFAG Board of Directors.",
  "To authorize the PFAG on a non-exclusive basis to use my individual image rights for the collective purpose of promoting the Association.",
  "To be bound by, comply with and observe the rules and regulations of the PFAG (available on www.pfag.com.gh) and any determinations or resolutions made by the Board of Directors.",
  "To authorize the PFAG to act on my behalf on any footballing related issue(s).",
];

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done"; name: string } | { kind: "error"; message: string; field?: string };

const today = () => new Date().toISOString().slice(0, 10);

function check(d: Record<string, string>): { message: string; field: string } | null {
  if (!d.surname?.trim()) return { field: "m-surname", message: "Please enter your surname." };
  if (!d.firstName?.trim()) return { field: "m-first", message: "Please enter your first name." };
  if (!d.dob) return { field: "m-dob", message: "Please enter your date of birth." };
  if (!/^[+\d][\d\s-]{8,}$/.test(d.phone ?? "")) return { field: "m-phone", message: "Please enter a mobile number we can reach, for example +233 24 000 0000." };
  if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) return { field: "m-email", message: "That email address looks incomplete." };
  if (!d.memberType) return { field: "m-cat-0", message: "Please choose your membership category." };
  if (!d.conditions) return { field: "m-conditions", message: "Please tick the box to agree to the conditions of PFAG membership." };
  if (!d.signature?.trim()) return { field: "m-sign", message: "Please type your full name as your signature." };
  return null;
}

export default function MembershipForm({ pdfUrl }: { pdfUrl?: string }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [category, setCategory] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
    const bad = check(data);
    if (bad) {
      setState({ kind: "error", ...bad });
      document.getElementById(bad.field)?.focus();
      return;
    }
    setState({ kind: "sending" });
    try {
      const photo = await prepareAttachment("photo", fd.get("photo") as File | null);
      const form = await prepareAttachment("form", fd.get("formFile") as File | null);
      if (photo.error || form.error) {
        const field = photo.error ? "m-photo" : "m-formfile";
        setState({ kind: "error", message: (photo.error || form.error)!, field });
        document.getElementById(field)?.focus();
        return;
      }
      const body = new FormData();
      for (const [k, v] of Object.entries(data)) body.set(k, v);
      body.set("action", "apply");
      body.set("form", "membership-form");
      body.set("name", `${data.firstName} ${data.surname}`.trim());
      body.set("consent", "on");
      if (photo.file) body.set("photo", photo.file);
      if (form.file) body.set("formFile", form.file);
      const res = await fetch("/api/membership", { method: "POST", body });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || "We couldn't send your form. Please try again or call PFAG.");
      setState({ kind: "done", name: data.firstName });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setState({ kind: "error", message: (err as Error).message });
    }
  }

  if (state.kind === "done")
    return (
      <div className="ok mform-done" role="status">
        <h2>Membership form received</h2>
        <p>Thank you, {state.name}. The PFAG membership team will contact you to confirm your membership and your membership number.</p>
      </div>
    );

  const invalid = (id: string) => (state.kind === "error" && state.field === id ? { "aria-invalid": true as const, "aria-describedby": "m-err" } : {});
  const paid = category === CATEGORIES[0].value;

  return (
    <form id="join" className="mform" noValidate onSubmit={submit}>
      <header className="mform-head">
        <div>
          <span className="kick">Professional Footballers Association of Ghana</span>
          <h2>Membership form</h2>
        </div>
        {pdfUrl && <a className="btn" href={pdfUrl}>Download the PDF form</a>}
      </header>

      <fieldset>
        <legend>Personal</legend>
        <div className="row2">
          <label>Surname<input name="surname" id="m-surname" autoComplete="family-name" required {...invalid("m-surname")} /></label>
          <label>First name<input name="firstName" id="m-first" autoComplete="given-name" required {...invalid("m-first")} /></label>
        </div>
        <div className="row2">
          <label>Date of birth<input name="dob" id="m-dob" type="date" max={today()} autoComplete="bday" required {...invalid("m-dob")} /></label>
          <label>Mobile<input name="phone" id="m-phone" type="tel" autoComplete="tel" placeholder="+233 24 000 0000" required {...invalid("m-phone")} /></label>
        </div>
        <label>Address<textarea name="address" id="m-address" rows={2} autoComplete="street-address" /></label>
        <div className="row2">
          <label>ID or passport number<input name="idNumber" id="m-id" autoComplete="off" /></label>
          <label>Club<input name="club" id="m-club" /></label>
        </div>
        <label>Email<input name="email" id="m-email" type="email" autoComplete="email" {...invalid("m-email")} /></label>
      </fieldset>

      <fieldset>
        <legend>Passport picture and form</legend>
        <div className="attach-row">
          <AttachField kind="photo" name="photo" id="m-photo" label="Passport picture" help="A clear photo of your face, like a passport photo." invalid={invalid("m-photo")} />
          <AttachField
            kind="form"
            name="formFile"
            id="m-formfile"
            label="Signed paper form (if you have one)"
            help={<>A PDF or photo of the signed PFAG form.{pdfUrl && <> <a href={pdfUrl}>Download the form</a>.</>}</>}
            invalid={invalid("m-formfile")}
          />
        </div>
      </fieldset>

      <fieldset>
        <legend>Membership category</legend>
        <p className="hint">I apply to be a member of the Professional Footballers Association of Ghana as:</p>
        <div className="cats" role="radiogroup">
          {CATEGORIES.map((c, i) => (
            <label key={c.value} className={`cat${category === c.value ? " on" : ""}`}>
              <input type="radio" name="memberType" id={`m-cat-${i}`} value={c.value} onChange={() => setCategory(c.value)} {...(i === 0 ? invalid("m-cat-0") : {})} />
              <span>{c.value}</span>
              <b>{c.fee}</b>
            </label>
          ))}
        </div>
        <p className="note">Note: any changes in membership subscription fees will be communicated to members in advance.</p>
      </fieldset>

      <fieldset>
        <legend>Conditions of PFAG membership</legend>
        <p className="hint">As a member of PFAG I agree:</p>
        <ol className="conds">
          {CONDITIONS.map((c) => <li key={c}>{c}</li>)}
        </ol>
        <label className="check"><input type="checkbox" name="conditions" id="m-conditions" {...invalid("m-conditions")} /><span>I agree to the conditions of PFAG membership above.</span></label>
      </fieldset>

      <fieldset>
        <legend>Payment options</legend>
        <p>Cash, cheque or bank payment. The PFAG will invoice your membership fees.</p>
        <dl className="bank">
          <div><dt>Name of the bank</dt><dd>GT Bank</dd></div>
          <div><dt>Welfare/Player Support account number</dt><dd>2021125772111</dd></div>
        </dl>
        {paid && <p className="hint">Expatriate professional players: wait for your invoice from PFAG before paying.</p>}
      </fieldset>

      <fieldset>
        <legend>Member authorization</legend>
        <div className="row2">
          <label>Signature (type your full name)<input name="signature" id="m-sign" className="sig" autoComplete="name" {...invalid("m-sign")} /></label>
          <label>Date<input name="signedOn" id="m-date" type="date" defaultValue={today()} readOnly /></label>
        </div>
        <p className="hint">Typing your name here counts as your signature on this form. Your details go only to the PFAG membership team.</p>
      </fieldset>

      <p className="err" id="m-err" role="alert">{state.kind === "error" ? state.message : ""}</p>
      <button className="btn red" type="submit" disabled={state.kind === "sending"}>
        {state.kind === "sending" ? "Sending…" : "Submit membership form"}
      </button>
    </form>
  );
}
