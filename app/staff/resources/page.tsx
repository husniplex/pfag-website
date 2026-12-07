import ActionForm from "@/components/staff/ActionForm";
import Uploader from "@/components/staff/Uploader";
import { requireStaff } from "@/lib/staff/auth";
import { saveResource } from "../_actions/content";
import { DeleteButton, fmt, localInput, mine, NotConnected, recent, ViewLink } from "../_content";

export const metadata = { title: "Resources" };

type Row = { _id: string; title: string; subtitle?: string; category: string; slug?: string; publishedAt?: string; createdBy?: string };

const WHERE: Record<string, string> = {
  Newsletters: "Newsletters page",
  Reports: "Reports page",
  Forms: "Forms page",
};

export default async function ResourcesPage() {
  const me = await requireStaff("content");
  const rows = await recent<Row>(
    `*[_type == "resource" && !(_id in path("drafts.**"))] | order(publishedAt desc)[0...40]{_id, title, subtitle, category, "slug": slug.current, publishedAt, createdBy}`,
  );
  return (
    <>
      <div className="stitle">
        <h1>Resources</h1>
        <p className="lede">Upload a PDF newsletter, report, guide or form. It becomes a flipbook anyone can read, listen to and download.</p>
      </div>
      <NotConnected />
      <section className="scard">
        <ActionForm action={saveResource} submit="Publish document" resetOnOk>
          <div className="row2">
            <label>Title<input name="title" required maxLength={140} placeholder="For example: PFAG Newsletter" /></label>
            <label>Subtitle (optional)<input name="subtitle" maxLength={140} placeholder="For example: December 2026" /></label>
          </div>
          <div className="row2">
            <label>Where it belongs
              <select name="category" required defaultValue="">
                <option value="" disabled>Choose…</option>
                {Object.entries(WHERE).map(([c, w]) => <option key={c} value={c}>{c} ({w})</option>)}
              </select>
            </label>
            <label>Cover colour
              <select name="coverColor" defaultValue="gold">
                <option value="gold">Gold</option><option value="red">Red</option><option value="green">Green</option><option value="black">Black</option>
              </select>
            </label>
          </div>
          <label>What it covers (helps people and the Ask PFAG assistant find it)<textarea name="summary" rows={3} maxLength={1000} /></label>
          <div className="row2">
            <Uploader kind="file" name="pdfAssetId" label="PDF file" />
            <label>Date (Ghana time)<input name="publishedAt" type="datetime-local" defaultValue={localInput()} /></label>
          </div>
        </ActionForm>
      </section>
      <ul className="list">
        {rows.map((r) => (
          <li key={r._id}>
            <span className="noimg pdf">PDF</span>
            <div><b>{r.title}</b><small>{[r.subtitle, r.category, fmt(r.publishedAt)].filter(Boolean).join(" · ")}</small></div>
            <div className="acts">
              {r.slug && <ViewLink href={`/library/${r.slug}`} />}
              {mine(me, r.createdBy) && <DeleteButton id={r._id} back="/staff/resources" what={`"${r.title}"`} />}
            </div>
          </li>
        ))}
        {!rows.length && <li className="empty">No documents uploaded here yet.</li>}
      </ul>
    </>
  );
}
