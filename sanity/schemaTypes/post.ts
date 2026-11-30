import { defineField, defineType } from "sanity";

export const CATEGORIES = [
  "PFAG",
  "Ghana Black Stars",
  "Black Queens",
  "Ghana Premier League",
  "Women's football",
  "Player welfare",
  "Programs",
  "Statements",
];

export const post = defineType({
  name: "post",
  title: "News post",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required().max(140) }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "category",
      type: "string",
      options: { list: CATEGORIES },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "publishedAt",
      title: "Publish date",
      type: "datetime",
      description: "Set a future date to schedule the post.",
      initialValue: () => new Date().toISOString(),
    }),
    defineField({ name: "author", type: "string" }),
    defineField({
      name: "excerpt",
      title: "Summary",
      type: "text",
      rows: 3,
      description: "One or two sentences shown on news cards and used by the Ask PFAG assistant.",
      validation: (r) => r.max(280),
    }),
    defineField({ name: "mainImage", title: "Main image", type: "image", options: { hotspot: true }, fields: [{ name: "alt", type: "string", title: "Alt text" }] }),
    defineField({
      name: "body",
      type: "array",
      of: [
        { type: "block" },
        { type: "image", options: { hotspot: true }, fields: [{ name: "alt", type: "string", title: "Alt text" }] },
        { type: "videoEmbed" },
      ],
    }),
    defineField({
      name: "legacyHtml",
      title: "Imported body (old site)",
      type: "text",
      readOnly: true,
      hidden: ({ value }) => !value,
      description: "Body imported from the old WordPress site. Write new content in Body above.",
    }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "category", media: "mainImage" } },
});
