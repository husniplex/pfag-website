import type { Metadata } from "next";
import CategoryShelf from "@/components/CategoryShelf";

export const metadata: Metadata = { title: "Forms" };
export const revalidate = 60;

export default function Page() {
  return <CategoryShelf category="Forms" title="Forms" lede="PFAG forms to download and print. You can also apply for membership online." />;
}
