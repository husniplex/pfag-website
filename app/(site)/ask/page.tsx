import type { Metadata } from "next";
import AskPanel from "@/components/AskPanel";

export const metadata: Metadata = { title: "Ask PFAG" };

export default function AskPage() {
  return <section className="band"><div className="wrap"><AskPanel /></div></section>;
}
