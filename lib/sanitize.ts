/**
 * Light clean-up for posts imported from the old WordPress site.
 * The HTML comes from PFAG's own site, but we still strip anything that can run code.
 */
export function sanitizeLegacyHtml(html: string): string {
  return html
    .replace(/<(script|style|object|embed|form|input|button)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|object|embed|input|meta|link)[^>]*\/?>/gi, "")
    .replace(/<iframe(?![^>]*src="https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\/)[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "$1=$2#$2");
}
