import { defineField, defineType } from "sanity";

export const videoEmbed = defineType({
  name: "videoEmbed",
  title: "Video or audio",
  type: "object",
  fields: [
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "url",
      title: "YouTube link or audio file URL",
      type: "url",
      validation: (r) => r.required(),
    }),
  ],
});
