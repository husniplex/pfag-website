import Link from "next/link";
import type { Post } from "@/lib/types";

export function formatDate(iso?: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default function NewsGrid({ posts }: { posts: Post[] }) {
  return (
    <div className="grid3">
      {posts.map((p) => (
        <article className="card" key={p.slug}>
          <span className="tag">{p.category}</span>
          <h3>{p.title}</h3>
          {p.publishedAt && <p className="meta">{formatDate(p.publishedAt)}</p>}
          {p.excerpt && <p>{p.excerpt}</p>}
          <Link className="more" href={`/news/${p.slug}`}>Read more<span className="skip"> about {p.title}</span></Link>
        </article>
      ))}
    </div>
  );
}
