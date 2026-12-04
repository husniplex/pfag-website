import Link from "next/link";
import Shelf from "@/components/Shelf";
import { getResources } from "@/lib/content";

const OTHERS = [
  { href: "/newsletters", label: "Newsletters" },
  { href: "/reports", label: "Reports" },
  { href: "/forms", label: "Forms" },
  { href: "/library", label: "All resources" },
];

export default async function CategoryShelf({ category, title, lede }: { category: string; title: string; lede: string }) {
  const resources = (await getResources()).filter((r) => r.category === category);
  return (
    <>
      <div className="pagehead wrap">
        <div className="crumbs" role="navigation" aria-label="Breadcrumb">
          <Link href="/">Home</Link> › <Link href="/library">Resources</Link> › <span aria-current="page">{title}</span>
        </div>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
      </div>
      <section className="band" style={{ paddingTop: 24 }}>
        <div className="wrap">
          {resources.length ? (
            <Shelf resources={resources} filters={false} />
          ) : (
            <p className="lede">No {title.toLowerCase()} have been published yet. Check back soon.</p>
          )}
          <div className="filters" style={{ marginTop: 40, justifyContent: "center" }}>
            {OTHERS.filter((o) => o.label !== title).map((o) => (
              <Link key={o.href} className="chip" href={o.href}>{o.label}</Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
