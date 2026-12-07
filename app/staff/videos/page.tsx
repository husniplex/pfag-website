import ActionForm from "@/components/staff/ActionForm";
import { requireStaff } from "@/lib/staff/auth";
import { youTubeId } from "@/lib/youtube";
import { saveVideo } from "../_actions/content";
import { DeleteButton, fmt, localInput, mine, NotConnected, recent } from "../_content";

export const metadata = { title: "Videos" };

type Row = { _id: string; title: string; url: string; publishedAt?: string; createdBy?: string };

export default async function VideosPage() {
  const me = await requireStaff("content");
  const rows = await recent<Row>(`*[_type == "video" && !(_id in path("drafts.**"))] | order(publishedAt desc)[0...40]{_id, title, url, publishedAt, createdBy}`);
  return (
    <>
      <div className="stitle">
        <h1>Videos</h1>
        <p className="lede">Upload the video to the PFAG YouTube channel first, then paste its link here. It appears on the Media page.</p>
      </div>
      <NotConnected />
      <section className="scard">
        <ActionForm action={saveVideo} submit="Add video" resetOnOk>
          <div className="row2">
            <label>Title<input name="title" required maxLength={140} /></label>
            <label>YouTube link<input name="url" type="url" required placeholder="https://youtu.be/…" /></label>
          </div>
          <div className="row2">
            <label>Short description (optional)<textarea name="description" rows={2} maxLength={600} /></label>
            <label>Date (Ghana time)<input name="publishedAt" type="datetime-local" defaultValue={localInput()} /></label>
          </div>
        </ActionForm>
      </section>
      <ul className="list">
        {rows.map((r) => {
          const id = youTubeId(r.url);
          return (
            <li key={r._id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {id ? <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" /> : <span className="noimg" />}
              <div><b>{r.title}</b><small>{fmt(r.publishedAt)}</small></div>
              <div className="acts">
                <a className="btn sm" href={r.url} target="_blank" rel="noopener noreferrer">Watch</a>
                {mine(me, r.createdBy) && <DeleteButton id={r._id} back="/staff/videos" what={`"${r.title}"`} />}
              </div>
            </li>
          );
        })}
        {!rows.length && <li className="empty">No videos added here yet. Featured videos set in the Studio still show on the Media page.</li>}
      </ul>
    </>
  );
}
