import "server-only";
import data from "./wp-archive.json";
import type { GalleryMonth, WpPage } from "./wordpress";

/**
 * A copy of the About pages and the photo gallery as they were on the old WordPress site
 * (captured by scripts/snapshot-wordpress.ts). Used once WordPress is switched off
 * (WP_BASE_URL=off); photo paths point at /wp-uploads/, served from the Blob copy.
 * A page written in the Studio still wins over this copy.
 */
export const archivedAbout = data.about as unknown as Record<string, WpPage>;
export const archivedGallery = data.gallery as unknown as GalleryMonth[];
