import { defineField, defineType } from "sanity";

export const event = defineType({
  name: "event",
  title: "Event",
  type: "document",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "start", title: "Starts", type: "datetime", validation: (r) => r.required() }),
    defineField({ name: "end", title: "Ends", type: "datetime" }),
    defineField({ name: "location", type: "string", description: "For example: Accra Sports Stadium" }),
    defineField({ name: "description", type: "text", rows: 4 }),
    defineField({ name: "link", title: "Registration or details link", type: "url" }),
    defineField({ name: "image", type: "image", options: { hotspot: true } }),
  ],
  orderings: [{ title: "Soonest first", name: "startAsc", by: [{ field: "start", direction: "asc" }] }],
  preview: { select: { title: "title", subtitle: "location", media: "image" } },
});
