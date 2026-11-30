import type { Settings } from "@/lib/types";

export const ICONS: Record<string, string> = {
  whatsapp: "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.4-.3z",
  x: "M18.2 2h3.4l-7.4 8.5L23 22h-6.8l-5.3-7-6.1 7H1.4l7.9-9L1 2h7l4.8 6.4zm-1.2 18h1.9L7.1 3.9H5.1z",
  facebook: "M14 8.5V6.6c0-.9.6-1.1 1-1.1h2.6V1.6L14 1.5c-4 0-4.9 3-4.9 4.9v2.1H6.8v4h2.3V23H14V12.5h3.3l.4-4z",
  instagram: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 2.2c-2.7 0-3 0-4 .1-4.3.2-5.5 2.5-5.7 5.7-.1 1-.1 1.4-.1 4s0 3 .1 4c.2 3.2 1.4 5.5 5.7 5.7 1 .1 1.3.1 4 .1s3 0 4-.1c3.2-.2 5.5-1.4 5.7-5.7.1-1 .1-1.3.1-4s0-3-.1-4c-.2-4.3-2.5-5.5-5.7-5.7-1-.1-1.3-.1-4-.1zm0 1.8c2.6 0 2.9 0 4 .1 2.4.1 3.8 1.2 3.9 3.9.1 1 .1 1.3.1 4s0 2.9-.1 4c-.1 2.6-1.4 3.8-3.9 3.9-1 .1-1.3.1-4 .1s-2.9 0-4-.1c-2.6-.1-3.8-1.4-3.9-3.9-.1-1-.1-1.3-.1-4s0-2.9.1-4C4.2 5.4 5.4 4.2 8 4.1c1-.1 1.3-.1 4-.1z",
  youtube: "M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3z",
  tiktok: "M16.6 2h-3.4v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.4 6.4 0 1 0 5.4 6.3V8.6a8 8 0 0 0 4.4 1.3V6.5a4.5 4.5 0 0 1-4.4-4.5z",
  app: "M4 2.5v19l10.2-9.5zm11.6 8.2L6.6 2.1l11.5 6.6zm0 2.6 2.5 2.4-11.5 6.6zm3.8-3.7L21.8 11a1.2 1.2 0 0 1 0 2l-2.4 1.4-2.7-2.4z",
};

export function socialCards(settings: Settings) {
  return [
    { key: "x", url: settings.x, title: "@pfagOfficial on X", text: "Match-day messages, statements and player engagement visits as they happen." },
    { key: "facebook", url: settings.facebook, title: "facebook.com/pfaghana", text: "Statements, photos and match-day support." },
    { key: "instagram", url: settings.instagram, title: "@pfaghana on Instagram", text: "Player stories, behind the scenes and reels." },
    { key: "youtube", url: settings.youtube, title: "PFAG on YouTube", text: "Every PFAG video in one place: programs, interviews and events." },
    { key: "tiktok", url: settings.tiktok, title: "PFAG on TikTok", text: "Short videos from the pitch and the PFAG office." },
    {
      key: "whatsapp",
      url: settings.phone ? `https://wa.me/${settings.phone.replace(/\D/g, "")}` : undefined,
      title: `WhatsApp ${settings.phone}`,
      text: "Chat with the PFAG office.",
    },
    { key: "app", url: settings.app, title: "PFAG App", text: "Your membership record, news and alerts on Android." },
  ].filter((c): c is { key: string; url: string; title: string; text: string } => Boolean(c.url));
}

export default function Social({ settings }: { settings: Settings }) {
  const cards = socialCards(settings);
  return (
    <section className="band" id="social" style={{ background: "var(--s1)", borderTop: "1px solid var(--line)" }}>
      <div className="wrap">
        <div className="head"><h2>Follow PFAG</h2></div>
        <div className="soc">
          {cards.map((c) => (
            <a className="card" key={c.key} href={c.url} rel="noopener">
              <span className="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[c.key]} /></svg></span>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
