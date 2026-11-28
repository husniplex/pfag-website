import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Flipbook from "@/components/Flipbook";
import { getResource } from "@/lib/content";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getResource((await params).slug);
  return r ? { title: r.title, description: r.summary } : {};
}

export default async function ReaderPage({ params }: Props) {
  const resource = await getResource((await params).slug);
  if (!resource) notFound();
  return <Flipbook resource={resource} />;
}
