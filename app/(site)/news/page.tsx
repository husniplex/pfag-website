import type { Metadata } from "next";
import NewsArchive from "@/components/NewsArchive";
import { getNewsYears, getPostsForYear } from "@/lib/content";

export const metadata: Metadata = { title: "News" };
export const revalidate = 60;

type Props = { searchParams: Promise<{ year?: string }> };

export default async function NewsPage({ searchParams }: Props) {
  const years = await getNewsYears();
  const asked = Number((await searchParams).year);
  const year = years.includes(asked) ? asked : years[0];
  const posts = await getPostsForYear(year);
  return (
    <>
      <div className="pagehead wrap"><h1>News and statements</h1><p className="lede">Player welfare, club visits, national teams and statements from PFAG.</p></div>
      <section className="band" style={{ paddingTop: 24 }}><div className="wrap"><NewsArchive years={years} year={year} posts={posts} /></div></section>
    </>
  );
}
