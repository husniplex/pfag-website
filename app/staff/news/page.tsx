import Link from "next/link";
import { requireStaff } from "@/lib/staff/auth";
import { DeleteButton, fmt, mine, NotConnected, recent, ViewLink } from "../_content";

export const metadata = { title: "News" };

type Row = { _id: string; title: string; category: string; publishedAt?: string; slug?: string; author?: string; createdBy?: string; imageUrl?: string };

export default async function NewsList({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const me = await requireStaff("content");
  const { saved } = await searchParams;
  const rows = await recent<Row>(
    `*[_type == "post" && !(_id in path("drafts.**"))] | order(publishedAt desc)[0...40]{_id, title, category, publishedAt, "slug": slug.current, author, createdBy, "imageUrl": mainImage.asset->url}`,
  );
  const now = Date.now();
  return (
    <>
      <div className="stitle row">
        <div>
          <h1>News</h1>
          <p className="lede">Stories appear on the home page, the Newsroom and the news ticker.</p>
        </div>
        <Link className="btn pri" href="/staff/news/new">Write a story</Link>
      </div>
      <NotConnected />
      {saved && <p className="okmsg" role="status">Saved. It can take up to a minute to show on the website.</p>}
      <ul className="list">
        {rows.map((r) => (
          <li key={r._id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.imageUrl ? <img src={`${r.imageUrl}?w=160&h=110&fit=crop&auto=format`} alt="" /> : <span className="noimg" />}
            <div>
              <b>{r.title}</b>
              <small>
                {r.category} · {r.publishedAt && new Date(r.publishedAt).getTime() > now ? `Scheduled for ${fmt(r.publishedAt)}` : fmt(r.publishedAt)}
                {r.author ? ` · ${r.author}` : ""}
              </small>
            </div>
            <div className="acts">
              {r.slug && <ViewLink href={`/news/${r.slug}`} />}
              {mine(me, r.createdBy) && <Link className="btn sm" href={`/staff/news/${r._id}`}>Edit</Link>}
              {mine(me, r.createdBy) && <DeleteButton id={r._id} back="/staff/news" what={`"${r.title}"`} />}
            </div>
          </li>
        ))}
        {!rows.length && <li className="empty">No stories yet.</li>}
      </ul>
    </>
  );
}
