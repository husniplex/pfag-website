"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CATEGORIES } from "@/lib/newsCategories";
import { youTubeId } from "@/lib/youtube";
import { assertStaff, can, type StaffUser } from "@/lib/staff/auth";
import { blocksToText, newKey, textToBlocks, uniqueSlug, writeClient } from "@/lib/staff/sanity";
import type { FormState } from "./state";

const s = (fd: FormData, k: string, max = 4000) => String(fd.get(k) ?? "").trim().slice(0, max);
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");
const TYPES = ["post", "gallery", "video", "resource"] as const;
type DocType = (typeof TYPES)[number];
const RESOURCE_CATEGORIES = ["Newsletters", "Reports", "Forms"];

/** Ghana keeps GMT all year, so the time typed in the form is UTC. */
function when(fd: FormData, k: string): string {
  const v = s(fd, k);
  const d = v ? new Date(/Z$|[+-]\d\d:\d\d$/.test(v) ? v : `${v}${v.length === 10 ? "T00:00" : ""}Z`) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function refresh() {
  revalidatePath("/", "layout");
}

/** Creators may change what they added; administrators may change anything. */
async function mayEdit(user: StaffUser, id: string): Promise<{ _type: string; createdBy?: string; body?: unknown[] } | null> {
  const doc = await writeClient().getDocument<{ _type: string; createdBy?: string; body?: unknown[] }>(id);
  if (!doc) return null;
  if (!can(user, "admin") && doc.createdBy !== user.email) throw new Error("Only the person who added this, or an administrator, can change it.");
  return doc;
}

const imageRef = (assetId: string, extra: Record<string, unknown> = {}) => ({
  _type: "image",
  asset: { _type: "reference", _ref: assetId },
  ...extra,
});

export async function saveNews(_: FormState, fd: FormData): Promise<FormState> {
  let id = s(fd, "id");
  try {
    const user = await assertStaff("content");
    const title = s(fd, "title", 140);
    const category = s(fd, "category");
    const text = s(fd, "body", 50000);
    const video = s(fd, "video", 300);
    if (!title) return { error: "Give the story a headline." };
    if (!CATEGORIES.includes(category)) return { error: "Choose a category." };
    if (!text) return { error: "Write the story first." };
    if (video && !youTubeId(video)) return { error: "The video link must be a YouTube link." };
    const body: Record<string, unknown>[] = textToBlocks(text);
    if (video) body.push({ _type: "videoEmbed", _key: newKey(), title, url: video });

    const fields: Record<string, unknown> = {
      title,
      category,
      excerpt: s(fd, "excerpt", 280) || undefined,
      publishedAt: when(fd, "publishedAt"),
      body,
    };
    const image = s(fd, "imageAssetId", 200);
    if (image) fields.mainImage = imageRef(image, { alt: s(fd, "imageAlt", 200) || title });

    const c = writeClient();
    if (id) {
      const doc = await mayEdit(user, id);
      if (!doc) return { error: "That story no longer exists." };
      if (!blocksToText(doc.body as never)) return { error: "This story has formatting from the Studio. Please edit it in the Studio." };
      const patch = c.patch(id).set(fields);
      if (fd.get("removeImage") === "on" && !image) patch.unset(["mainImage"]);
      if (!fields.excerpt) patch.unset(["excerpt"]);
      await patch.commit();
    } else {
      const slug = await uniqueSlug("post", title);
      const doc = await c.create({ _type: "post", slug: { _type: "slug", current: slug }, author: user.name, createdBy: user.email, ...fields });
      id = doc._id;
    }
    refresh();
  } catch (e) {
    return { error: msg(e) };
  }
  redirect(`/staff/news?saved=${encodeURIComponent(id)}`);
}

export async function saveGallery(_: FormState, fd: FormData): Promise<FormState> {
  const id = s(fd, "id");
  try {
    const user = await assertStaff("content");
    const title = s(fd, "title", 140);
    const assets = fd.getAll("imageAssetId").map(String).filter(Boolean);
    const captions = fd.getAll("caption").map((c) => String(c).trim().slice(0, 200));
    const images = assets.map((a, i) => imageRef(a, { _key: newKey(), caption: captions[i] || undefined }));
    const c = writeClient();
    if (id) {
      if (!(await mayEdit(user, id))) return { error: "That album no longer exists." };
      if (!images.length) return { error: "Add at least one photo." };
      await c.patch(id).setIfMissing({ images: [] }).append("images", images).commit();
      refresh();
      return { ok: `Added ${images.length} photo${images.length > 1 ? "s" : ""}.` };
    }
    if (!title) return { error: "Give the album a title." };
    if (!images.length) return { error: "Add at least one photo." };
    const slug = await uniqueSlug("gallery", title);
    await c.create({
      _type: "gallery",
      title,
      slug: { _type: "slug", current: slug },
      date: s(fd, "date", 10) || new Date().toISOString().slice(0, 10),
      images,
      createdBy: user.email,
    });
    refresh();
    return { ok: `Published "${title}" with ${images.length} photo${images.length > 1 ? "s" : ""}.` };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function removePhoto(fd: FormData) {
  const user = await assertStaff("content");
  const id = s(fd, "id");
  const photo = s(fd, "key", 40);
  if (await mayEdit(user, id)) await writeClient().patch(id).unset([`images[_key=="${photo.replace(/[^\w-]/g, "")}"]`]).commit();
  refresh();
}

export async function saveVideo(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const user = await assertStaff("content");
    const title = s(fd, "title", 140);
    const url = s(fd, "url", 300);
    if (!title) return { error: "Give the video a title." };
    if (!youTubeId(url)) return { error: "Paste a YouTube link, for example https://youtu.be/…" };
    await writeClient().create({
      _type: "video",
      title,
      url,
      description: s(fd, "description", 600) || undefined,
      publishedAt: when(fd, "publishedAt"),
      createdBy: user.email,
    });
    refresh();
    return { ok: `Added "${title}" to the Media page.` };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function saveResource(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const user = await assertStaff("content");
    const title = s(fd, "title", 140);
    const category = s(fd, "category");
    const pdf = s(fd, "pdfAssetId", 200);
    if (!title) return { error: "Give the document a title." };
    if (!RESOURCE_CATEGORIES.includes(category)) return { error: "Choose where it belongs." };
    if (!pdf) return { error: "Upload the PDF first." };
    const color = s(fd, "coverColor");
    await writeClient().create({
      _type: "resource",
      title,
      slug: { _type: "slug", current: await uniqueSlug("resource", title) },
      subtitle: s(fd, "subtitle", 140) || undefined,
      category,
      summary: s(fd, "summary", 1000) || undefined,
      coverColor: ["gold", "red", "green", "black"].includes(color) ? color : "gold",
      pdf: { _type: "file", asset: { _type: "reference", _ref: pdf } },
      publishedAt: when(fd, "publishedAt"),
      createdBy: user.email,
    });
    refresh();
    return { ok: `Published "${title}" in ${category}.` };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function deleteContent(fd: FormData) {
  const user = await assertStaff("content");
  const id = s(fd, "id", 200);
  const doc = await mayEdit(user, id);
  if (doc && (TYPES as readonly string[]).includes(doc._type)) {
    await writeClient().delete(id);
    refresh();
  }
  const back = s(fd, "back", 100);
  redirect(back.startsWith("/staff/") ? back : "/staff");
}

export type { DocType };
