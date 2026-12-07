import ActionForm from "@/components/staff/ActionForm";
import Confirm from "@/components/staff/Confirm";
import Uploader from "@/components/staff/Uploader";
import { requireStaff } from "@/lib/staff/auth";
import { removePhoto, saveGallery } from "../_actions/content";
import { DeleteButton, mine, NotConnected, recent } from "../_content";

export const metadata = { title: "Photos" };

type Album = { _id: string; title: string; date?: string; createdBy?: string; images: { _key: string; url: string; caption?: string }[] };

export default async function PhotosPage() {
  const me = await requireStaff("content");
  const albums = await recent<Album>(
    `*[_type == "gallery" && !(_id in path("drafts.**"))] | order(date desc)[0...30]{_id, title, date, createdBy, "images": images[]{_key, "url": asset->url, caption}}`,
  );
  return (
    <>
      <div className="stitle">
        <h1>Photos</h1>
        <p className="lede">Albums appear in the photo gallery on the Media page.</p>
      </div>
      <NotConnected />
      <section className="scard">
        <h2 className="h3">New album</h2>
        <ActionForm action={saveGallery} submit="Publish album" resetOnOk>
          <div className="row2">
            <label>Album title<input name="title" required maxLength={140} placeholder="For example: PFAG Awards 2026" /></label>
            <label>Date<input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} /></label>
          </div>
          <Uploader kind="image" name="imageAssetId" multiple captions label="Photos" />
        </ActionForm>
      </section>
      {albums.map((a) => (
        <section key={a._id} className="scard">
          <div className="stitle row">
            <div>
              <h2 className="h3">{a.title}</h2>
              <small className="hint">{a.date} · {a.images?.length ?? 0} photos</small>
            </div>
            {mine(me, a.createdBy) && <DeleteButton id={a._id} back="/staff/photos" what={`the album "${a.title}" and all its photos`} />}
          </div>
          <ul className="grid-photos">
            {(a.images ?? []).map((img) => (
              <li key={img._key}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${img.url}?w=300&h=220&fit=crop&auto=format`} alt={img.caption ?? ""} loading="lazy" />
                {mine(me, a.createdBy) && (
                  <form action={removePhoto}>
                    <input type="hidden" name="id" value={a._id} />
                    <input type="hidden" name="key" value={img._key} />
                    <Confirm label="Remove" question="Remove this photo from the album?" className="btn sm danger over" />
                  </form>
                )}
              </li>
            ))}
          </ul>
          {mine(me, a.createdBy) && (
            <details>
              <summary className="btn sm">Add more photos</summary>
              <ActionForm action={saveGallery} submit="Add to album" resetOnOk>
                <input type="hidden" name="id" value={a._id} />
                <Uploader kind="image" name="imageAssetId" multiple captions label="Photos" />
              </ActionForm>
            </details>
          )}
        </section>
      ))}
    </>
  );
}
