import type { Metadata } from "next";
import PhotoArchive from "@/components/PhotoArchive";
import { getGalleries, getPhotoArchive, getSettings, getVideos } from "@/lib/content";

export const metadata: Metadata = { title: "Media" };
export const revalidate = 60;

/** Turns a YouTube link into its video ID for a privacy-friendly embed. */
function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export default async function MediaPage() {
  const [settings, galleries, archive, added] = await Promise.all([getSettings(), getGalleries(), getPhotoArchive(), getVideos()]);
  const seen = new Set<string>();
  const videos = [...added, ...(settings.featuredVideos ?? [])]
    .map((v) => ({ ...v, id: youtubeId(v.url) }))
    .filter((v) => v.id && !seen.has(v.id) && seen.add(v.id));
  return (
    <>
      <div className="pagehead wrap">
        <h1>Media</h1>
        <p className="lede">Videos and photos from PFAG programs, club visits and events.</p>
      </div>
      <section className="band" style={{ paddingTop: 24 }}>
        <div className="wrap">
          <div className="head">
            <h2>Videos</h2>
            {settings.youtube && <a className="btn" href={settings.youtube} rel="noopener">All videos on YouTube</a>}
          </div>
          <div className="videos">
            {videos.map((v) => (
              <figure key={v.id}>
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${v.id}`}
                  title={v.title}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
                <figcaption>{v.title}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <section className="band lib" id="photos">
        <div className="wrap">
          <div className="head"><h2>Photo gallery</h2></div>
          {archive.length > 0 && <PhotoArchive months={archive} />}
          {galleries.length ? (
            galleries.map((g) => (
              <div key={g.slug} id={g.slug} style={{ marginBottom: 40 }}>
                <h3 style={{ marginBottom: 14 }}>{g.title}</h3>
                <div className="photos">
                  {g.images.map((img, i) => (
                    <a key={i} href={img.url} rel="noopener">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`${img.url}?w=600&h=450&fit=crop&auto=format`} alt={img.caption ?? g.title} loading="lazy" />
                    </a>
                  ))}
                </div>
              </div>
            ))
          ) : archive.length ? null : (
            <p className="lede">Photo galleries from PFAG events will appear here. See the latest photos on Instagram meanwhile.</p>
          )}
        </div>
      </section>
    </>
  );
}
