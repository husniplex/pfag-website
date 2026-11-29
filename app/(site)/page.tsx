import Link from "next/link";
import AskPanel from "@/components/AskPanel";
import Hero from "@/components/Hero";
import JoinForm from "@/components/JoinForm";
import Newsroom from "@/components/Newsroom";
import Shelf from "@/components/Shelf";
import Social from "@/components/Social";
import TacticsBoard from "@/components/TacticsBoard";
import Tiers from "@/components/Tiers";
import { getPosts, getResources, getSettings } from "@/lib/content";

export const revalidate = 60;

export default async function Home() {
  const [posts, resources, settings] = await Promise.all([getPosts(6), getResources(), getSettings()]);
  return (
    <>
      <Hero
        videoUrl={settings.heroVideoUrl}
        youTube={settings.heroYouTube || settings.featuredVideos?.[0]?.url}
        posterUrl={settings.heroPosterUrl}
        headline={settings.heroHeadline}
      />
      <TacticsBoard />
      <section className="band news-band" id="news">
        <div className="wrap">
          <div className="head"><h2><span className="onair">Newsroom</span> Latest from PFAG</h2><Link className="btn" href="/news">All news</Link></div>
          <Newsroom posts={posts} />
        </div>
      </section>
      <section className="band" id="membership">
        <div className="wrap mem">
          <div>
            <h2>One union for every stage of a career</h2>
            <p className="lede">Members get a voice in how Ghanaian football is run, plus practical help when a contract, club or career goes wrong.</p>
            <Tiers />
          </div>
          <JoinForm />
        </div>
      </section>
      <section className="band lib" id="library">
        <div className="wrap">
          <div className="head">
            <div>
              <h2>Resource library</h2>
              <p className="lede">Newsletters, contract guides and handbooks open as books anyone can page through, listen to, and watch. No sign-in needed.</p>
            </div>
            <Link className="btn" href="/library">Open the library</Link>
          </div>
          <Shelf resources={resources.slice(0, 8)} filters={false} />
        </div>
      </section>
      <section className="band" id="ask"><div className="wrap"><AskPanel /></div></section>
      <Social settings={settings} />
    </>
  );
}
