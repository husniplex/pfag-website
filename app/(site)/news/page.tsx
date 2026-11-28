import type { Metadata } from "next";
import NewsGrid from "@/components/NewsGrid";
import { getPosts } from "@/lib/content";

export const metadata: Metadata = { title: "News" };
export const revalidate = 60;

export default async function NewsPage() {
  const posts = await getPosts(60);
  return (
    <>
      <div className="pagehead wrap"><h1>News and statements</h1><p className="lede">Player welfare, club visits, national teams and statements from PFAG.</p></div>
      <section className="band" style={{ paddingTop: 24 }}><div className="wrap"><NewsGrid posts={posts} /></div></section>
    </>
  );
}
