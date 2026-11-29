import { defineField, defineType } from "sanity";

export const settings = defineType({
  name: "settings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({
      name: "heroVideo",
      title: "Home page background video (MP4)",
      description: "A short, silent clip (10 to 30 seconds, under 15 MB) that loops behind the home page headline.",
      type: "file",
      options: { accept: "video/mp4,video/webm" },
    }),
    defineField({
      name: "heroYouTube",
      title: "Or a YouTube video for the background",
      description: "Used only when no MP4 is uploaded. If both are empty, the PFAG training video plays. Videos always play muted.",
      type: "url",
    }),
    defineField({
      name: "heroPoster",
      title: "Background still image",
      description: "Shown while the video loads, and to visitors who turn off motion.",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({ name: "heroHeadline", title: "Home page headline", type: "string" }),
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
