import { defineField, defineType } from "sanity";
import { createdBy } from "./createdBy";

export const resource = defineType({
  name: "resource",
  title: "Library document",
  type: "document",
  description: "Upload a PDF and it appears in the public resource library as a flipbook.",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", type: "slug", options: { source: "title" }, validation: (r) => r.required() }),
    defineField({ name: "subtitle", type: "string", description: "For example: Newsletter, October 2026" }),
    defineField({
      name: "category",
      type: "string",
      options: { list: ["Newsletters", "Reports", "Forms", "Guides", "Programs", "Policies"] },
      description: "Newsletters, Reports and Forms each have their own page on the site.",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "pdf",
      title: "PDF file",
      type: "file",
      options: { accept: "application/pdf" },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "summary",
      type: "text",
      rows: 3,
      description: "What this document covers. Helps people and the Ask PFAG assistant find it.",
    }),
    defineField({
      name: "coverColor",
      title: "Cover colour",
      type: "string",
      options: {
        list: [
          { title: "Gold", value: "gold" },
          { title: "Red", value: "red" },
          { title: "Green", value: "green" },
          { title: "Black", value: "black" },
        ],
        layout: "radio",
      },
      initialValue: "gold",
    }),
    defineField({
      name: "media",
      title: "Videos and audio",
      type: "array",
      of: [{ type: "videoEmbed" }],
      description: "Optional YouTube links or audio shown with the flipbook.",
    }),
    defineField({ name: "publishedAt", type: "datetime", initialValue: () => new Date().toISOString() }),
    createdBy,
  ],
  preview: { select: { title: "title", subtitle: "subtitle" } },
});
