import Link from "next/link";
import PositionsRail from "@/components/PositionsRail";
import { ICONS } from "@/components/Social";
import type { PfagEvent, Settings } from "@/lib/types";

const NAMES: Record<string, string> = { x: "X", facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", tiktok: "TikTok", app: "PFAG App" };

function day(iso: string) {
  const d = new Date(iso);
  return { d: d.toLocaleDateString("en-GB", { day: "numeric" }), m: d.toLocaleDateString("en-GB", { month: "short" }) };
}

/** Right column on the home page: join, upcoming fixtures, follow, contact. */
export default function RightPanel({ settings, events }: { settings: Settings; events: PfagEvent[] }) {
  const socials = (["x", "facebook", "instagram", "youtube", "tiktok", "app"] as const)
    .map((k) => [k, settings[k]] as const)
    .filter((s): s is readonly [typeof s[0], string] => Boolean(s[1]));
  return (
    <aside className="side" aria-label="PFAG at a glance">
      <div className="box joinbox">
        <h3>Are you a pro footballer?</h3>
        <p>Local, abroad or retired, PFAG is your union.</p>
        <Link className="btn pri" href="/membership#join">Join PFAG</Link>
      </div>
      <div className="box"><PositionsRail /></div>
      <div className="box">
        <h3><span className="live" /> Fixtures</h3>
        {events.length ? (
          <ul className="fix">
            {events.slice(0, 3).map((e) => {
              const { d, m } = day(e.start);
              return (
                <li key={e._id}>
                  <span className="dt"><b>{d}</b>{m}</span>
                  <span><b>{e.title}</b>{e.location && <small>{e.location}</small>}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>No events scheduled right now.</p>
        )}
        <Link className="more" href="/events">All events</Link>
      </div>
      <div className="box chalkbox">
        <h3>Ask PFAG</h3>
        <p>Unpaid wages, contracts, transfers: get an answer straight away.</p>
        <Link className="btn ghost" href="/ask">Ask a question</Link>
      </div>
      <div className="box">
        <h3>Follow PFAG</h3>
        <div className="icons">
          {socials.map(([k, url]) => (
            <a key={k} href={url} target="_blank" rel="noopener noreferrer" aria-label={NAMES[k]}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[k]} /></svg>
            </a>
          ))}
        </div>
      </div>
      <div className="box">
        <h3>Contact</h3>
        <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a>
        <a href={`mailto:${settings.email}`}>{settings.email}</a>
      </div>
    </aside>
  );
}
