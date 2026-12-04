import Link from "next/link";
import { PortableText } from "@portabletext/react";
import TeamDirectory from "@/components/TeamDirectory";
import { getPeople } from "@/lib/content";
import { sanitizeLegacyHtml } from "@/lib/sanitize";
import type { Page } from "@/lib/types";

export default async function PageView({ page }: { page: Page }) {
  const people = page.people && page.people !== "None" ? await getPeople(page.people) : [];
  const back = page.section === "Programs" ? "/about#programs" : "/about";
  return (
    <>
      <article className="article">
        <Link href={back} className="meta">← {page.section === "Programs" ? "Programs" : "About PFAG"}</Link>
        <h1>{page.title}</h1>
        {page.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="hero-img" src={`${page.imageUrl}?w=1400&auto=format`} alt={page.imageAlt ?? ""} />
        )}
        {!(page.profiles || page.gallery || page.teams) || page.legacyHtml ? (
        <div className="body">
          {Array.isArray(page.body) && page.body.length > 0 ? (
            <PortableText value={page.body as never} />
          ) : page.legacyHtml ? (
            <div dangerouslySetInnerHTML={{ __html: sanitizeLegacyHtml(page.legacyHtml) }} />
          ) : page.profiles || page.gallery || page.teams ? null : (
            <p>{page.summary}</p>
          )}
        </div>
        ) : null}
      </article>
      {page.profiles && page.profiles.length > 0 && (
        <section className="band" style={{ paddingTop: 0 }}>
          <div className="wrap profiles">
            {page.profiles.map((p) => (
              <article className="card profile" key={p.name}>
                {p.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photo} alt={p.name} loading="lazy" />
                ) : (
                  <span className="initials" aria-hidden="true">{p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                )}
                <div>
                  <h2>{p.name}</h2>
                  {p.role && <p className="role">{p.role}</p>}
                  {p.bio.map((b, i) => <p key={i}>{b}</p>)}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {page.teams && page.teams.length > 0 && (
        <section className="band" style={{ paddingTop: 0 }}>
          <div className="wrap"><TeamDirectory teams={page.teams} /></div>
        </section>
      )}
      {page.gallery && page.gallery.length > 0 && (
        <section className="band" style={{ paddingTop: 0 }}>
          <div className="wrap gallery-grid">
            {page.gallery.map((src, i) => (
              <a key={src} href={src} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`PFAG Legends, photo ${i + 1}`} loading="lazy" />
              </a>
            ))}
          </div>
        </section>
      )}
      {people.length > 0 && (
        <section className="band" style={{ paddingTop: 0 }}>
          <div className="wrap people">
            {people.map((p) => (
              <div className="card person" key={p.name}>
                {p.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`${p.photoUrl}?w=400&h=400&fit=crop&auto=format`} alt={p.name} />
                ) : (
                  <span className="initials" aria-hidden="true">{p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
                )}
                <h3>{p.name}</h3>
                {p.role && <p className="role">{p.role}</p>}
                {p.bio && <p>{p.bio}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
