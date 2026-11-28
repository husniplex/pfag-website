import { defineField, defineType } from "sanity";

export const person = defineType({
  name: "person",
  title: "Person",
  type: "document",
  description: "Board members, staff and PFAG Legends.",
  fields: [
    defineField({ name: "name", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "group",
      type: "string",
      options: { list: ["Board", "Staff", "Legends"], layout: "radio" },
      validation: (r) => r.required(),
    }),
    defineField({ name: "role", type: "string", description: "For example: President, General Secretary, former Black Stars midfielder" }),
    defineField({ name: "photo", type: "image", options: { hotspot: true } }),
    defineField({ name: "bio", type: "text", rows: 4 }),
    defineField({ name: "order", type: "number", initialValue: 10 }),
  ],
  orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
  preview: { select: { title: "name", subtitle: "role", media: "photo" } },
});
