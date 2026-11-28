import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageView from "@/components/PageView";
import { getPage } from "@/lib/content";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug);
  return page ? { title: page.title, description: page.summary } : {};
}

export default async function ProgramsPage({ params }: Props) {
  const page = await getPage((await params).slug);
  if (!page || page.section !== "Programs") notFound();
  return <PageView page={page} />;
}
