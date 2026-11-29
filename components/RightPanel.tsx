import Link from "next/link";
import PositionsRail from "@/components/PositionsRail";
import Shelf from "@/components/Shelf";
import { ICONS, socialCards } from "@/components/Social";
import type { PfagEvent, Resource, Settings } from "@/lib/types";

function day(iso: string) {
  const d = new Date(iso);
  return { d: d.toLocaleDateString("en-GB", { day: "numeric" }), m: d.toLocaleDateString("en-GB", { month: "short" }) };
}

/** Right column on the home page: join, upcoming fixtures, follow, contact. */
export default function RightPanel({ settings, events, resources }: { settings: Settings; events: PfagEvent[]; resources: Resource[] }) {
  return (
    <aside className="side" aria-label="PFAG at a glance">
      <div className="box joinbox">
        <h3>Are you a pro footballer?</h3>
        <p>Local, abroad or retired, PFAG is your union.</p>
        <Link className="btn pri" href="/membership#join">Join PFAG</Link>
      </div>
      <div className="box"><PositionsRail /></div>
      <div className="box libbox" id="library">
        <h3>Resource library</h3>
        <p>Newsletters and guides that open as books. Free for everyone.</p>
        <Shelf resources={resources} filters={false} />
        <Link className="more" href="/library">Open the library</Link>
      </div>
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
      <div className="box" id="social">
        <h3>Follow PFAG</h3>
        <ul className="follow">
          {socialCards(settings).map((c) => (
            <li key={c.key}>
              <a href={c.url} target="_blank" rel="noopener noreferrer">
                <span className="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[c.key]} /></svg></span>
                <span><b>{c.title}</b><small>{c.text}</small></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="box">
        <h3>Contact</h3>
        <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a>
        <a href={`mailto:${settings.email}`}>{settings.email}</a>
      </div>
    </aside>
  );
}
