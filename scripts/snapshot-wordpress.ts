// Captures the About pages and gallery from WordPress into lib/wp-archive.json.
// Run: NODE_USE_ENV_PROXY=1 WP_BASE_URL=https://old.pfag.com.gh node --experimental-strip-types --conditions=react-server scripts/snapshot-wordpress.ts "$PWD/lib/wordpress.ts" "$PWD/lib/wp-archive.json"
import { writeFileSync } from "node:fs";
const wp = await import(process.argv[2]);
const about: Record<string, unknown> = {};
for (const slug of Object.keys(wp.WP_ABOUT_PAGES)) {
  const p = await wp.wpAboutPage(slug);
  if (!p) throw new Error("missing " + slug);
  about[slug] = p;
}
const gallery = await wp.wpGallery();
if (!gallery?.length) throw new Error("no gallery");
writeFileSync(process.argv[3], JSON.stringify({ capturedAt: new Date().toISOString(), about, gallery }, null, 1) + "\n");
console.log(Object.keys(about).length, "pages,", gallery.length, "months,", gallery.reduce((n: number, m: any) => n + m.photos.length, 0), "photos");
