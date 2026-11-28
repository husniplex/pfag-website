import Image from "next/image";
import Link from "next/link";
import type { Settings } from "@/lib/types";

export default function Footer({ settings }: { settings: Settings }) {
  const social = [
    ["X", settings.x],
    ["Facebook", settings.facebook],
    ["Instagram", settings.instagram],
    ["YouTube", settings.youtube],
    ["TikTok", settings.tiktok],
    ["PFAG App", settings.app],
  ].filter((s): s is [string, string] => Boolean(s[1]));
  return (
    <footer className="band" id="contact">
      <div className="wrap foot">
        <div>
          <Link className="logo" href="/" style={{ padding: 0 }}>
            <Image src="/pfag-logo.png" alt="PFAG" width={381} height={152} />
          </Link>
          <p style={{ marginTop: 10 }}>The Professional Footballers&apos; Association of Ghana. Run by players, for players.</p>
        </div>
        <div>
          <h3>Contact</h3>
          <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a>
          <a href={`mailto:${settings.email}`}>{settings.email}</a>
          <p style={{ whiteSpace: "pre-line" }}>{settings.address}</p>
        </div>
        <div>
          <h3>Follow</h3>
          {social.map(([label, url]) => (
            <a key={label} href={url} rel="noopener">{label}</a>
          ))}
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/about">About PFAG</Link>
          <Link href="/membership">Membership</Link>
          <Link href="/library">Resource library</Link>
          <Link href="/ask">Ask PFAG</Link>
          <Link href="/news">News</Link>
          <Link href="/events">Events</Link>
          <Link href="/media">Media</Link>
          <Link href="/studio">Publisher login</Link>
        </div>
      </div>
      <p className="wrap note">© {new Date().getFullYear()} The Professional Footballers&apos; Association of Ghana.</p>
    </footer>
  );
}
