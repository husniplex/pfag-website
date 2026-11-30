import Link from "next/link";
import type { Post } from "@/lib/types";

/** Broadcast-style "Latest" strip under the menu, fed by the newest posts. */
export default function NewsTicker({ posts }: { posts: Post[] }) {
  if (!posts.length) return null;
  const items = posts.map((p) => (
    <Link key={p.slug} href={`/news/${p.slug}`}>{p.title}</Link>
  ));
  return (
    <div className="ticker" role="region" aria-label="Latest news">
      <b>Latest</b>
      <div className="track">
        <div className="run">
          {items}
          <span aria-hidden="true" className="dup">
            {posts.map((p) => <Link key={p.slug} href={`/news/${p.slug}`} tabIndex={-1}>{p.title}</Link>)}
          </span>
        </div>
      </div>
    </div>
  );
}
