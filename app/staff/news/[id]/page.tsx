import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/staff/auth";
import { blocksToText, writeClient } from "@/lib/staff/sanity";
import { mine } from "../../_content";
import NewsForm from "../NewsForm";

export const metadata = { title: "Edit story" };

type Doc = { _id: string; title: string; category: string; excerpt?: string; publishedAt?: string; body?: never[]; createdBy?: string; imageUrl?: string; imageAlt?: string };

export default async function EditStory({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("content");
  const { id } = await params;
  const doc = await writeClient()
    .fetch<Doc | null>(`*[_type == "post" && _id == $id][0]{_id, title, category, excerpt, publishedAt, body, createdBy, "imageUrl": mainImage.asset->url, "imageAlt": mainImage.alt}`, { id }, { cache: "no-store" })
    .catch(() => null);
  if (!doc) notFound();
  const text = blocksToText(doc.body);
  return (
    <>
      <div className="stitle"><h1>Edit story</h1></div>
      {!mine(me, doc.createdBy) ? (
        <p className="warn">Only the person who wrote this story, or an administrator, can change it.</p>
      ) : !text ? (
        <p className="warn">This story uses formatting from the Studio (links, bold text or pictures in the text). Please edit it in the <Link href="/studio">Studio</Link> so nothing is lost.</p>
      ) : (
        <section className="scard">
          <NewsForm v={{ ...doc, id: doc._id, body: text.text, video: text.video }} />
        </section>
      )}
    </>
  );
}
