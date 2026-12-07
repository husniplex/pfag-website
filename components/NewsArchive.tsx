import Link from "next/link";
import NewsGrid from "@/components/NewsGrid";
import type { Post } from "@/lib/types";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** News for one year, in a section per month, with a tab for each year. */
export default function NewsArchive({ years, year, posts }: { years: number[]; year: number; posts: Post[] }) {
  const months: { month: number; posts: Post[] }[] = [];
  for (const p of posts) {
    const m = p.publishedAt ? new Date(p.publishedAt).getUTCMonth() : -1;
    const last = months[months.length - 1];
    if (last && last.month === m) last.posts.push(p);
    else months.push({ month: m, posts: [p] });
  }
  return (
    <div className="archive">
      <nav className="filters years" aria-label="Year">
        {years.map((y) => (
          <Link key={y} className="chip" href={y === years[0] ? "/news" : `/news?year=${y}`} aria-current={y === year ? "page" : undefined} scroll={false}>
            {y}
          </Link>
        ))}
      </nav>
      {months.length ? (
        months.map(({ month, posts: list }) => (
          <section key={month} className="month" aria-label={month < 0 ? `${year}` : `${MONTHS[month]} ${year}`}>
            <h3>
              {month < 0 ? year : `${MONTHS[month]} ${year}`} <span>{list.length} {list.length === 1 ? "story" : "stories"}</span>
            </h3>
            <NewsGrid posts={list} />
          </section>
        ))
      ) : (
        <p className="lede">No news from {year}.</p>
      )}
    </div>
  );
}
