import Link from "next/link";
import AskPanel from "@/components/AskPanel";
import Hero from "@/components/Hero";
import JoinForm from "@/components/JoinForm";
import Newsroom from "@/components/Newsroom";
import PositionsRail from "@/components/PositionsRail";
import RightPanel from "@/components/RightPanel";
import Shelf from "@/components/Shelf";
import Social from "@/components/Social";
import Tiers from "@/components/Tiers";
import { getEvents, getPosts, getResources, getSettings } from "@/lib/content";

export const revalidate = 60;

export default async function Home() {
  const [posts, resources, settings, events] = await Promise.all([getPosts(6), getResources(), getSettings(), getEvents()]);
  return (
    <>
      <div className="portal">
        <div className="p-video">
          <Hero
            videoUrl={settings.heroVideoUrl}
            youTube={settings.heroYouTube}
            posterUrl={settings.heroPosterUrl}
            headline={settings.heroHeadline}
          />
        </div>
        <div className="p-right"><RightPanel settings={settings} events={events.upcoming} /></div>
        <div className="p-pos"><PositionsRail /></div>
        <div className="p-main">
          <section id="news">
            <div className="head"><h2><span className="onair">Newsroom</span> Latest from PFAG</h2><Link className="btn" href="/news">All news</Link></div>
            <Newsroom posts={posts} />
          </section>
          <section id="membership">
            <h2>One union for every stage of a career</h2>
            <p className="lede">Members get a voice in how Ghanaian football is run, plus practical help when a contract, club or career goes wrong.</p>
            <div className="mem"><Tiers /><JoinForm /></div>
          </section>
          <section id="library">
            <div className="head">
              <div>
                <h2>Resource library</h2>
                <p className="lede">Newsletters, contract guides and handbooks open as books anyone can page through, listen to, and watch. No sign-in needed.</p>
              </div>
              <Link className="btn" href="/library">Open the library</Link>
            </div>
            <Shelf resources={resources.slice(0, 6)} filters={false} />
          </section>
          <section id="ask"><AskPanel /></section>
        </div>
      </div>
      <Social settings={settings} />
    </>
  );
}
