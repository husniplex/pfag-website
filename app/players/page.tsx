import Image from "next/image";
import Link from "next/link";
import { mailEnabled } from "@/lib/mail";
import { requirePlayer } from "@/lib/players/auth";

export const metadata = { title: "My PFAG" };

const fmt = (d?: string | null) =>
  d ? new Date(d.length === 10 ? `${d}T00:00:00Z` : d.replace(" ", "T") + "Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";

export default async function PlayerHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const me = await requirePlayer();
  const { welcome } = await searchParams;
  const details: [string, string | null][] = [
    ["Membership number", me.membershipNo],
    ["Category", me.memberType],
    ["Club", me.club],
    ["Position", me.position],
    ["Country", me.country],
    ["Date of birth", fmt(me.dob)],
    ["Email", me.email],
    ["Mobile", me.phone],
    ["Member since", me.status === "active" ? fmt(me.approvedAt ?? me.createdAt) : null],
  ];
  return (
    <>
      <div className="stitle">
        <h1>{welcome ? `Welcome to PFAG, ${me.firstName}` : `Hello, ${me.firstName}`}</h1>
        {me.status === "pending" ? (
          <p className="warn">Your account is waiting for the membership team to check it. You&apos;ll get full member access once it&apos;s approved{me.email && mailEnabled ? ", and we'll email you" : ""}.</p>
        ) : (
          <p className="lede">Your PFAG membership at a glance.</p>
        )}
      </div>
      <div className="cols">
        <section>
          <div className={`mcard${me.status === "active" ? "" : " pending"}`} aria-label="Membership card">
            <div className="mtop">
              <Image src="/pfag-logo.png" alt="PFAG" width={381} height={152} />
              <span>{me.status === "active" ? "Member" : "Pending"}</span>
            </div>
            <b className="mname">{me.name}</b>
            <span className="mno">{me.membershipNo}</span>
            <span className="mmeta">{[me.memberType, me.club].filter(Boolean).join(" · ") || "Professional Footballers' Association of Ghana"}</span>
            <div className="mstripe" aria-hidden="true"><i /><i /><i /></div>
          </div>
          <p className="hint">Show this card at PFAG events and when you contact the office.</p>
        </section>
        <section className="scard">
          <h2 className="h3">My details</h2>
          <dl className="fields">
            {details.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="sactions" style={{ marginTop: 14 }}><Link className="btn sm" href="/players/account">Update my details</Link></p>
        </section>
      </div>
      <div className="tiles">
        <Link className="tile" href="/contact"><b>✉</b><span>Message the membership team</span></Link>
        <Link className="tile" href="/ask"><b>?</b><span>Ask PFAG about contracts, welfare or membership</span></Link>
        <Link className="tile" href="/newsletters"><b>▤</b><span>Read the latest newsletters and reports</span></Link>
        <Link className="tile" href="/news"><b>★</b><span>PFAG news</span></Link>
      </div>
    </>
  );
}
