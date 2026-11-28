import { defineField, defineType } from "sanity";

export const settings = defineType({
  name: "settings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({ name: "phone", type: "string" }),
    defineField({ name: "email", type: "string" }),
    defineField({ name: "address", type: "text", rows: 3 }),
    defineField({ name: "x", title: "X (Twitter) URL", type: "url" }),
    defineField({ name: "facebook", title: "Facebook URL", type: "url" }),
    defineField({ name: "instagram", title: "Instagram URL", type: "url" }),
    defineField({ name: "youtube", title: "YouTube channel URL", type: "url" }),
    defineField({ name: "tiktok", title: "TikTok URL", type: "url" }),
    defineField({ name: "app", title: "PFAG App (Google Play) URL", type: "url" }),
    defineField({
      name: "featuredVideos",
      title: "Featured videos",
      type: "array",
      of: [{ type: "videoEmbed" }],
    }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
