import Link from "next/link";

export default function NotFound() {
  return (
    <section className="band"><div className="wrap">
      <h1 style={{ fontSize: 40 }}>Page not found</h1>
      <p className="lede">This page may have moved when PFAG launched its new website.</p>
      <div className="cta"><Link className="btn pri" href="/">Home</Link><Link className="btn" href="/news">News</Link><Link className="btn" href="/ask">Ask PFAG</Link></div>
    </div></section>
  );
}
