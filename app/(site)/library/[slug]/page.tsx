import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Flipbook from "@/components/Flipbook";
import { getResource } from "@/lib/content";
import { LISTEN_LANGS, type ListenLang } from "@/lib/listen";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getResource((await params).slug);
  return r ? { title: r.title, description: r.summary } : {};
}

export default async function ReaderPage({ params }: Props) {
  const resource = await getResource((await params).slug);
  if (!resource) notFound();
  // Ghanaian voices need a Khaya AI key; Hausa is translated by Claude, so it also needs the Anthropic key.
  const voices: ListenLang[] = process.env.KHAYA_API_KEY
    ? LISTEN_LANGS.map((l) => l.id).filter((id) => id !== "hau" || !!process.env.ANTHROPIC_API_KEY)
    : [];
  return <Flipbook resource={resource} voices={voices} />;
}
