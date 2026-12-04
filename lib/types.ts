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
  heroVideoUrl?: string;
  heroYouTube?: string;
  heroPosterUrl?: string;
  heroHeadline?: string;
};

export type Page = {
  slug: string;
  title: string;
  section: "About" | "Programs";
  summary?: string;
  imageUrl?: string;
  imageAlt?: string;
  body?: unknown[];
  legacyHtml?: string;
  people?: "None" | "Board" | "Staff" | "Legends";
  /** Imported from the old site: board members with photos and biographies. */
  profiles?: { name: string; role?: string; photo?: string; bio: string[] }[];
  /** Imported from the old site: the secretariat by team (organisational chart). */
  teams?: { name: string; people: { name: string; role?: string; photo?: string; bio: string[] }[] }[];
  /** Imported from the old site: a photo gallery (PFAG Legends). */
  gallery?: string[];
};

export type Person = { name: string; group: string; role?: string; photoUrl?: string; bio?: string };

export type PfagEvent = {
  _id: string;
  title: string;
  start: string;
  end?: string;
  location?: string;
  description?: string;
  link?: string;
  imageUrl?: string;
};

export type Gallery = { slug: string; title: string; date?: string; images: { url: string; caption?: string }[] };
