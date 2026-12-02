import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/components/NewsGrid";
import type { Post } from "@/lib/types";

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
            </div>
            <div className="mini-copy">
              <span className="cat">{p.category}</span>
              <b>{p.title}</b>
              {p.publishedAt && <small>{formatDate(p.publishedAt)}</small>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
