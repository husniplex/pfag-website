import { defineField, defineType } from "sanity";
import { createdBy } from "./createdBy";

export const gallery = defineType({
  name: "gallery",
  title: "Photo gallery",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "slug", options: { source: "title" }, validation: (r) => r.required() }),
    defineField({ name: "date", type: "date" }),
    defineField({
      name: "images",
      type: "array",
      of: [{ type: "image", options: { hotspot: true }, fields: [{ name: "caption", type: "string" }] }],
      options: { layout: "grid" },
      validation: (r) => r.min(1),
    }),
    createdBy,
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "date", media: "images.0" } },
});
