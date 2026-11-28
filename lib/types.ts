export type Media = { title: string; url: string };

export type Post = {
  slug: string;
  title: string;
  category: string;
  excerpt?: string;
  publishedAt?: string;
  author?: string;
  imageUrl?: string;
  imageAlt?: string;
  body?: unknown[];
  legacyHtml?: string;
};

/** A page of a built-in sample document (used until real PDFs are uploaded). */
export type SamplePage = { heading: string; paragraphs: string[]; video?: Media };

export type Resource = {
  slug: string;
  title: string;
  subtitle?: string;
  category: string;
  summary?: string;
  coverColor: "gold" | "red" | "green" | "black";
  pdfUrl?: string;
  samplePages?: SamplePage[];
  media?: Media[];
};

export type Settings = {
  phone: string;
  email: string;
  address: string;
  x?: string;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
  app?: string;
  featuredVideos?: Media[];
};
