import Link from "next/link";
import { PortableText } from "@portabletext/react";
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
        <div className="body">
          {Array.isArray(page.body) && page.body.length > 0 ? (
            <PortableText value={page.body as never} />
          ) : page.legacyHtml ? (
            <div dangerouslySetInnerHTML={{ __html: sanitizeLegacyHtml(page.legacyHtml) }} />
          ) : (
            <p>{page.summary}</p>
          )}
        </div>
      </article>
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
