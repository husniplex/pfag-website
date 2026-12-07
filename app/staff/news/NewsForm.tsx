import ActionForm from "@/components/staff/ActionForm";
import Uploader from "@/components/staff/Uploader";
import { CATEGORIES } from "@/lib/newsCategories";
import { saveNews } from "../_actions/content";
import { localInput } from "../_content";

export type NewsValues = { id?: string; title?: string; category?: string; excerpt?: string; body?: string; video?: string; publishedAt?: string; imageUrl?: string; imageAlt?: string };

export default function NewsForm({ v = {} }: { v?: NewsValues }) {
  return (
    <ActionForm action={saveNews} submit={v.id ? "Save changes" : "Publish story"}>
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <label>Headline<input name="title" defaultValue={v.title} maxLength={140} required /></label>
      <div className="row2">
        <label>Category
          <select name="category" defaultValue={v.category ?? ""} required>
            <option value="" disabled>Choose…</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Publish date and time (Ghana time)
          <input name="publishedAt" type="datetime-local" defaultValue={localInput(v.publishedAt)} />
          <small className="hint">Pick a future time to schedule the story.</small>
        </label>
      </div>
      <label>Summary (one or two sentences for the news cards)<textarea name="excerpt" rows={2} maxLength={280} defaultValue={v.excerpt} /></label>
      <label>Story
        <textarea name="body" rows={14} defaultValue={v.body} required />
        <small className="hint">Leave an empty line between paragraphs. Start a line with ## for a subheading.</small>
      </label>
      <div className="row2">
        <div>
          {v.imageUrl && (
            <div className="current">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${v.imageUrl}?w=320&auto=format`} alt="" />
              <label className="check"><input type="checkbox" name="removeImage" /><span>Remove this photo</span></label>
            </div>
          )}
          <Uploader kind="image" name="imageAssetId" label={v.imageUrl ? "Replace the main photo" : "Main photo"} />
          <label>Photo description (for people using screen readers)<input name="imageAlt" defaultValue={v.imageAlt} maxLength={200} /></label>
        </div>
        <label>YouTube video (optional, shown under the story)<input name="video" type="url" defaultValue={v.video} placeholder="https://youtu.be/…" /></label>
      </div>
    </ActionForm>
  );
}
