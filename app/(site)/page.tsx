import Link from "next/link";
import AskPanel from "@/components/AskPanel";
import Hero from "@/components/Hero";
import JoinForm from "@/components/JoinForm";
import { oldFilesAvailable } from "@/lib/wordpress";
import Newsroom from "@/components/Newsroom";
import RightPanel from "@/components/RightPanel";
import Tiers from "@/components/Tiers";
import { getPosts, getSettings } from "@/lib/content";
import { getGplFixtures } from "@/lib/fixtures";

export const revalidate = 60;

export default async function Home() {
  const [posts, settings, gpl] = await Promise.all([getPosts(6), getSettings(), getGplFixtures()]);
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
        <div className="p-head head"><h2><span className="onair">Newsroom</span> Latest from PFAG</h2><Link className="btn" href="/news">All news</Link></div>
        <div className="p-right"><RightPanel settings={settings} gpl={gpl} /></div>
        <div className="p-main">
          <section id="news">
            <Newsroom posts={posts} />
          </section>
          <section id="membership">
            <h2>One union for every stage of a career</h2>
            <p className="lede">Members get a voice in how Ghanaian football is run, plus practical help when a contract, club or career goes wrong.</p>
            <div className="mem"><Tiers /><JoinForm pdfUrl={oldFilesAvailable ? "/wp-uploads/2015/07/PFAG-Membership-Form.pdf" : undefined} /></div>
          </section>
          <section id="ask"><AskPanel /></section>
        </div>
      </div>
    </>
  );
}
