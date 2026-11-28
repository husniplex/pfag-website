import type { Metadata } from "next";
import Shelf from "@/components/Shelf";
import { getResources } from "@/lib/content";

export const metadata: Metadata = { title: "Resource library" };
export const revalidate = 60;

export default async function LibraryPage() {
  const resources = await getResources();
  return (
    <>
      <div className="pagehead wrap">
        <h1>Resource library</h1>
        <p className="lede">Newsletters, guides and reports from PFAG. Open any document as a book, listen to it, or download the PDF. Free for everyone.</p>
      </div>
      <section className="band" style={{ paddingTop: 24 }}><div className="wrap"><Shelf resources={resources} /></div></section>
    </>
  );
}
