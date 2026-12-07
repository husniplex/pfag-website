import { defineField, defineType } from "sanity";
import { createdBy } from "./createdBy";

export const video = defineType({
  name: "video",
  title: "Video",
  type: "document",
  description: "A YouTube video shown on the Media page.",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required().max(140) }),
    defineField({ name: "url", title: "YouTube link", type: "url", validation: (r) => r.required() }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({ name: "publishedAt", title: "Date", type: "datetime", initialValue: () => new Date().toISOString() }),
    createdBy,
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "publishedAt", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "url" } },
});
