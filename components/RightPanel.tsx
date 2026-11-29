import Link from "next/link";
import PositionsRail from "@/components/PositionsRail";
import Shelf from "@/components/Shelf";
import { ICONS, socialCards } from "@/components/Social";
import type { PfagEvent, Resource, Settings } from "@/lib/types";

const WHATSAPP =
  "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.4-.3z";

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
        <h3>Contact us</h3>
        <p className="addr">{settings.address}</p>
        <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a>
        <a href={`mailto:${settings.email}`}>{settings.email}</a>
        <a className="btn wa" href={`https://wa.me/${settings.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={WHATSAPP} /></svg>
          Chat on WhatsApp
        </a>
        <div className="map">
          <iframe
            title="Map: Accra Sports Stadium"
            src="https://maps.google.com/maps?q=Accra%20Sports%20Stadium%2C%20Accra%2C%20Ghana&z=16&output=embed"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
        <a className="more" href="https://www.google.com/maps/search/?api=1&query=Accra+Sports+Stadium+Accra+Ghana" target="_blank" rel="noopener noreferrer">
          Get directions
        </a>
      </div>
    </aside>
  );
}
