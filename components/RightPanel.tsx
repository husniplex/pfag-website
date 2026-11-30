import Link from "next/link";
import PositionsRail from "@/components/PositionsRail";
import { ICONS, socialCards } from "@/components/Social";
import type { Fixture, GplFixtures } from "@/lib/fixtures";
import type { Settings } from "@/lib/types";

function Team({ name, logo }: { name: string; logo?: string }) {
  return (
    <span className="tm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {logo ? <img src={logo} alt="" width={18} height={18} loading="lazy" /> : <i aria-hidden="true">{name.slice(0, 1)}</i>}
      {name}
    </span>
  );
}

function Match({ f, result = false }: { f: Fixture; result?: boolean }) {
  const d = new Date(f.kickoff);
  const day = d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "Africa/Accra" });
  const mon = d.toLocaleDateString("en-GB", { month: "short", timeZone: "Africa/Accra" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });
  return (
    <li className={result ? "res" : undefined}>
      <span className="dt"><b>{day}</b>{mon}</span>
      <span className="teams">
        <Team name={f.home} logo={f.homeLogo} />
        <Team name={f.away} logo={f.awayLogo} />
      </span>
      <span className="sc">
        {result ? (<><b>{f.homeScore}</b><b>{f.awayScore}</b></>) : <small>{time}</small>}
      </span>
    </li>
  );
}

/** Right column on the home page: join, positions, follow, GPL fixtures. */
export default function RightPanel({ settings, gpl }: { settings: Settings; gpl: GplFixtures }) {
  return (
    <aside className="side" aria-label="PFAG at a glance">
      <div className="box joinbox">
        <h3>Are you a pro footballer?</h3>
        <p>Local, abroad or retired, PFAG is your union.</p>
        <Link className="btn pri" href="/membership#join">Join PFAG</Link>
      </div>
      <div className="box"><PositionsRail /></div>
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
      <div className="box fixbox" id="fixtures">
        <h3><span className="live" /> Ghana Premier League</h3>
        {gpl.upcoming.length > 0 && (
          <>
            <p className="fx-label">Next matches</p>
            <ul className="fix">
              {gpl.upcoming.map((f) => <Match key={f.id} f={f} />)}
            </ul>
          </>
        )}
        {gpl.results.length > 0 && (
          <>
            <p className="fx-label">Latest results</p>
            <ul className="fix">
              {gpl.results.map((f) => <Match key={f.id} f={f} result />)}
            </ul>
          </>
        )}
        {!gpl.upcoming.length && !gpl.results.length && (
          <p>Fixtures appear here as soon as the league publishes them.</p>
        )}
        <Link className="more" href="/events">PFAG events</Link>
      </div>
    </aside>
  );
}
