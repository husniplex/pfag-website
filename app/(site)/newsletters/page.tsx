import type { Metadata } from "next";
import CategoryShelf from "@/components/CategoryShelf";

export const metadata: Metadata = { title: "Newsletters" };
export const revalidate = 60;

export default function Page() {
  return <CategoryShelf category="Newsletters" title="Newsletters" lede="Dza Ngbɛshi, PFAG's monthly newsletter. Open any issue as a book, listen to it, or download the PDF." />;
}
