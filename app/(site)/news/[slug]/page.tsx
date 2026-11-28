import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PortableText } from "@portabletext/react";
import { formatDate } from "@/components/NewsGrid";
import { getPost } from "@/lib/content";
import { sanitizeLegacyHtml } from "@/lib/sanitize";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="article">
      <Link href="/news" className="meta">← All news</Link>
      <p style={{ marginTop: 18 }}><span className="tag" style={{ color: "var(--gold)", fontWeight: 600 }}>{post.category}</span></p>
      <h1>{post.title}</h1>
      <p className="meta">{[post.author, formatDate(post.publishedAt)].filter(Boolean).join(" · ")}</p>
      {post.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="hero-img" src={`${post.imageUrl}?w=1400&auto=format`} alt={post.imageAlt ?? ""} />
      )}
      <div className="body">
        {Array.isArray(post.body) && post.body.length > 0 ? (
          <PortableText value={post.body as never} />
        ) : post.legacyHtml ? (
          <div dangerouslySetInnerHTML={{ __html: sanitizeLegacyHtml(post.legacyHtml) }} />
        ) : (
          <p>{post.excerpt}</p>
        )}
      </div>
    </article>
  );
}
