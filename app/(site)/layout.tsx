import Footer from "@/components/Footer";
import Nav from "@/components/Nav";
import NewsTicker from "@/components/NewsTicker";
import { getPosts, getSettings } from "@/lib/content";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, latest] = await Promise.all([getSettings(), getPosts(6)]);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <NewsTicker posts={latest} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
    </>
  );
}
