import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/components/NewsGrid";
import type { Post } from "@/lib/types";

/** The first sentence of an excerpt, for the one-line summary under each smaller story. */
function firstSentence(text: string) {
  const t = text.replace(/\s+/g, " ").trim();
  const m = t.match(/^.+?[.!?](?=\s|$)/);
  return m ? m[0] : t;
}

/** Newsroom: the newest story large on the left, the next four as a 2×2 grid of cards. */
export default function Newsroom({ posts }: { posts: Post[] }) {
  const [lead, ...rest] = posts;
  if (!lead) return null;
  return (
    <div className="newsroom">
      <Link className="lead" href={`/news/${lead.slug}`}>
        <div className="lead-img">
          {lead.imageUrl ? (
            <Image src={lead.imageUrl} alt={lead.imageAlt || ""} fill sizes="(max-width: 900px) 100vw, 60vw" />
          ) : (
            <div className="lead-fallback" aria-hidden="true" />
          )}
          <span className="bug">Breaking</span>
        </div>
        <div className="lead-copy">
          <span className="tag">{lead.category}</span>
          <h3>{lead.title}</h3>
          {lead.excerpt && <p>{lead.excerpt}</p>}
          {lead.publishedAt && <small>{formatDate(lead.publishedAt)}</small>}
        </div>
      </Link>
      <div className="minis">
        {rest.slice(0, 4).map((p) => (
          <Link key={p.slug} className="mini" href={`/news/${p.slug}`}>
            <div className="mini-img">
              {p.imageUrl ? (
                <Image src={p.imageUrl} alt={p.imageAlt || ""} fill sizes="(max-width: 900px) 50vw, 20vw" />
              ) : (
                <div className="lead-fallback" aria-hidden="true" />
              )}
              {p.category && <span className="tag">{p.category}</span>}
            </div>
            <div className="mini-copy">
              <b>{p.title}</b>
              {p.excerpt && <p className="mini-sum">{firstSentence(p.excerpt)}</p>}
              {p.publishedAt && <small>{formatDate(p.publishedAt)}</small>}
            </div>
          </Link>
        ))}
      </div>
      <div className="news-more">
        <Link className="btn pri" href="/news">More news<span aria-hidden="true"> →</span></Link>
      </div>
    </div>
  );
}
