import type { Metadata } from "next";
import Link from "next/link";
import { getPages } from "@/lib/content";
import type { Page } from "@/lib/types";

export const metadata: Metadata = { title: "About PFAG" };
export const revalidate = 60;

function Cards({ pages, base }: { pages: Page[]; base: string }) {
  return (
    <div className="grid3">
      {pages.map((p) => (
        <article className="card" key={p.slug}>
          <h3>{p.title}</h3>
          {p.summary && <p>{p.summary}</p>}
          <Link className="more" href={`${base}/${p.slug}`}>Open<span className="skip"> {p.title}</span></Link>
        </article>
      ))}
    </div>
  );
}

export default async function AboutPage() {
  const [about, programs] = await Promise.all([getPages("About"), getPages("Programs")]);
  return (
    <>
      <div className="pagehead wrap">
        <h1>About PFAG</h1>
        <p className="lede">The Professional Footballers&apos; Association of Ghana is the players&apos; union: run by players, for players, on and off the pitch.</p>
      </div>
      <section className="band" style={{ paddingTop: 24 }}><div className="wrap"><Cards pages={about} base="/about" /></div></section>
      <section className="band lib" id="programs">
        <div className="wrap">
          <div className="head"><h2>Programs</h2></div>
          <Cards pages={programs} base="/programs" />
        </div>
      </section>
    </>
  );
}
