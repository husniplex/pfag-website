import type { Metadata } from "next";
import Link from "next/link";
import { getEvents } from "@/lib/content";
import type { PfagEvent } from "@/lib/types";

export const metadata: Metadata = { title: "Events" };
export const revalidate = 60;

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", timeZone: "Africa/Accra" });
const month = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "short", timeZone: "Africa/Accra" });
const when = (e: PfagEvent) => {
  const t = (iso: string) =>
    new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });
  return e.end ? `${t(e.start)} to ${t(e.end)}` : t(e.start);
};

function List({ events }: { events: PfagEvent[] }) {
  return (
    <div className="events">
      {events.map((e) => (
        <article className="event" key={e._id}>
          <div className="date"><b>{day(e.start)}</b><span>{month(e.start)}</span></div>
          <div>
            <h3>{e.title}</h3>
            <p className="meta">{[when(e), e.location].filter(Boolean).join(" · ")}</p>
            {e.description && <p>{e.description}</p>}
            {e.link && <a className="more" href={e.link} rel="noopener">Details and registration</a>}
          </div>
        </article>
      ))}
    </div>
  );
}

export default async function EventsPage() {
  const { upcoming, past } = await getEvents();
  return (
    <>
      <div className="pagehead wrap">
        <h1>Events</h1>
        <p className="lede">Club engagement visits, training camps, coaching courses and PFAG gatherings. Times are Ghana time.</p>
      </div>
      <section className="band" style={{ paddingTop: 24 }}>
        <div className="wrap">
          {upcoming.length ? (
            <List events={upcoming} />
          ) : (
            <div className="card empty">
              <h3>No upcoming events are listed right now</h3>
              <p>Follow PFAG on social media for announcements, or ask us about upcoming programs.</p>
              <div className="cta"><Link className="btn" href="/#social">Follow PFAG</Link><Link className="btn" href="/ask">Ask PFAG</Link></div>
            </div>
          )}
          {past.length > 0 && (
            <>
              <h2 style={{ margin: "48px 0 20px", fontSize: 28 }}>Past events</h2>
              <List events={past} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
