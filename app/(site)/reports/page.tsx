import type { Metadata } from "next";
import CategoryShelf from "@/components/CategoryShelf";

export const metadata: Metadata = { title: "Reports" };
export const revalidate = 60;

export default function Page() {
  return <CategoryShelf category="Reports" title="Reports" lede="Reports from PFAG on player welfare, contracts and the state of the game in Ghana." />;
}
