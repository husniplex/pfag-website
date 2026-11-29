import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/components/NewsGrid";
import type { Post } from "@/lib/types";

const BARS = ["var(--red)", "var(--gold)", "var(--pitch)"];

/** Broadcast newsroom: a lead story and a running order of headlines. */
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
      <ol className="running">
        {rest.map((p, i) => (
          <li key={p.slug} style={{ ["--bar" as string]: BARS[i % BARS.length] }}>
            <Link href={`/news/${p.slug}`}>
              <span className="when">{p.publishedAt ? formatDate(p.publishedAt) : p.category}</span>
              <b>{p.title}</b>
              <span className="tag">{p.category}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
