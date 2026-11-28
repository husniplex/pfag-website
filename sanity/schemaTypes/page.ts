import { defineField, defineType } from "sanity";

export const page = defineType({
  name: "page",
  title: "Page",
  type: "document",
  description: "About and program pages, such as History, Values, Board of Directors or Football for WASH.",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "slug", options: { source: "title" }, validation: (r) => r.required() }),
    defineField({
      name: "section",
      type: "string",
      options: { list: ["About", "Programs"], layout: "radio" },
      initialValue: "About",
      validation: (r) => r.required(),
    }),
    defineField({ name: "summary", type: "text", rows: 2, description: "Shown on the section's index and used by Ask PFAG." }),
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
      name: "people",
      title: "Show people on this page",
      type: "string",
      options: { list: ["None", "Board", "Staff", "Legends"] },
      initialValue: "None",
      description: "For example, pick Board on the Board of Directors page.",
    }),
    defineField({ name: "order", type: "number", description: "Lower numbers come first in menus.", initialValue: 10 }),
    defineField({ name: "legacyHtml", title: "Imported body (old site)", type: "text", readOnly: true, hidden: ({ value }) => !value }),
  ],
  orderings: [{ title: "Menu order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "section" } },
});
