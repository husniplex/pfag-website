import type { Page, Post, Resource, Settings } from "./types";

/**
 * Built-in content so the site works before the CMS is connected.
 * Headlines come from pfag.com.gh; the document pages are sample text for review.
 */
export const sampleSettings: Settings = {
  phone: "+233 20 163 0757",
  email: "info@pfag.com.gh",
  address: "Inside Accra Sports Stadium\nP.O. Box MB 586, Ministries, Accra",
  x: "https://x.com/pfagOfficial",
  facebook: "https://www.facebook.com/pfaghana",
  instagram: "https://www.instagram.com/pfaghana",
  youtube: "https://www.youtube.com/channel/UCRxs9-R4sUbig5Ip3ajYjAA",
  app: "https://play.google.com/store/apps/details?id=gh.com.pfag",
  // Default home page background: the PFAG training video. Change it in the Studio under Site settings.
  heroYouTube: "https://youtu.be/k90tFySQCCE",
  featuredVideos: [
    { title: "PFAG Out-of-Contract Training Program", url: "https://youtu.be/k90tFySQCCE" },
    { title: "Inside the PFAG office", url: "https://www.youtube.com/watch?v=ubpD-pFqBvU" },
  ],
};

export const samplePosts: Post[] = [
  { slug: "dza-ngbeshi-october-2026", category: "PFAG", title: "Dza Ngbɛshi, October 2026 edition", excerpt: "The monthly PFAG newsletter: player visits, welfare updates and member stories." },
  { slug: "godwin-attram-black-stars-assistant-coach", category: "Ghana Black Stars", title: "Congratulations to Godwin Attram, new Black Stars assistant coach", excerpt: "A PFAG member and former Ghana international steps into the national team set-up." },
  { slug: "pfag-engages-lady-strikers-fc", category: "Women's football", title: "PFAG engages Lady Strikers FC players", excerpt: "Career and welfare session with players on contracts, wages and support." },
  { slug: "pfag-gfa-standard-player-contracts", category: "Ghana Premier League", title: "PFAG and GFA work on standard player contracts", excerpt: "Joint work with the Ghana Football Association on contracts that protect players." },
  { slug: "pfag-visit-samartex-fc", category: "Player welfare", title: "PFAG engagement visit to Samartex FC", excerpt: "Officers met players and officials on welfare and career development." },
  { slug: "pfag-mourns-dominic-frimpong", category: "Statements", title: "PFAG mourns Dominic Frimpong", excerpt: "Solidarity with Berekum Chelsea, the family and teammates." },
];

const video = { title: "Play the program video", url: "https://youtu.be/k90tFySQCCE" };

export const sampleResources: Resource[] = [
  {
    slug: "dza-ngbeshi-october-2026", title: "Dza Ngbɛshi", subtitle: "Newsletter, October 2026", category: "Newsletters", coverColor: "gold",
    summary: "Club engagement visits, Godwin Attram's Black Stars appointment and the Out-of-Contract Training Program.",
    samplePages: [
      { heading: "From the General Secretary", paragraphs: ["This month our officers visited clubs across the country to listen to players first-hand.", "Every visit ends the same way: a list of issues we take to clubs, the league and the GFA on your behalf."] },
      { heading: "On the road: Lady Strikers FC", paragraphs: ["Players raised contract length, match bonuses and medical cover.", "PFAG will follow up with the club management and report back to members in the next issue."] },
      { heading: "Godwin Attram joins the Black Stars staff", paragraphs: ["A PFAG member and former Ghana international is now assistant coach to the national team.", "His path from player to coach is exactly what our coaching and development program is for."] },
      { heading: "Watch: Out-of-Contract Training", paragraphs: ["Free agents train together under qualified coaches so they stay ready for the next contract."], video },
      { heading: "Get involved", paragraphs: ["Members can nominate a club for the next engagement visit through the Ask PFAG assistant or the PFAG App."] },
    ],
  },
  {
    slug: "know-your-contract", title: "Know your contract", subtitle: "Player guide", category: "Guides", coverColor: "red",
    summary: "What a professional contract must include, what to do when wages are late, and how contracts end.",
    samplePages: [
      { heading: "Why this guide", paragraphs: ["A professional contract is the most important document of your career. Read it before you sign, and keep a copy."] },
      { heading: "What every contract must state", paragraphs: ["Club and player names, start and end dates, monthly wage, bonuses, signing-on fee, and medical cover.", "If any of these is missing, ask PFAG to review it before you sign."] },
      { heading: "When wages are late", paragraphs: ["Write to the club and keep a copy. Record every missed payment with its date.", "Contact PFAG: we can raise the case with the club and, if needed, the GFA Player Status Committee."] },
      { heading: "Ending a contract", paragraphs: ["Termination must follow the contract and the GFA regulations. Never sign a mutual termination under pressure.", "Talk to PFAG first. Advice is confidential."] },
      { heading: "Where to get help", paragraphs: ["Call +233 20 163 0757 or email info@pfag.com.gh.", "You can also ask the PFAG Assistant at any hour."] },
    ],
  },
  {
    slug: "out-of-contract-training", title: "Out-of-Contract Training", subtitle: "Program handbook", category: "Programs", coverColor: "green",
    summary: "How the Out-of-Contract Training Program keeps free agents fit and visible to clubs.",
    samplePages: [
      { heading: "Who it is for", paragraphs: ["Professional players without a club who want to stay fit, sharp and visible to scouts."] },
      { heading: "How it works", paragraphs: ["Structured sessions under qualified coaches, fitness testing, and friendly matches watched by clubs."] },
      { heading: "Watch the program", paragraphs: ["See a training day from warm-up to match."], video },
      { heading: "How to register", paragraphs: ["Apply through the membership form or ask the PFAG Assistant. Bring your last contract and ID."] },
    ],
  },
  {
    slug: "life-after-football", title: "Life after football", subtitle: "Guide for former pros", category: "Guides", coverColor: "black",
    summary: "Coaching pathways, the PFAG Legends network and support for the move out of playing.",
    samplePages: [
      { heading: "The next chapter", paragraphs: ["Every career ends. Planning early makes the change easier for you and your family."] },
      { heading: "Coaching pathways", paragraphs: ["PFAG supports members into coaching courses and mentoring roles with young players."] },
      { heading: "PFAG Legends", paragraphs: ["Former professionals stay part of the union: events, community work and a voice for the next generation."] },
      { heading: "Talk to someone", paragraphs: ["Our team can connect you with education, business and wellbeing support. Start with the PFAG Assistant."] },
    ],
  },
];


/**
 * The page list mirrors the current site's menu. Their full text is imported from
 * the old WordPress site by `npm run migrate:wordpress`, so nothing is invented here.
 */
export const samplePages: Page[] = [
  { slug: "history", title: "History of PFAG", section: "About", summary: "How Anthony Baffoe's idea became Ghana's players' union: founded in 2009, launched in Accra in 2010 and accredited by FIFPRO." },
  { slug: "values", title: "Values of PFAG", section: "About", summary: "The PFAG TRIP: Trust, Respect, Interest and Professionalism." },
  { slug: "board-of-directors", title: "Board of Directors", section: "About", summary: "The former and current players who lead PFAG, from Samuel Kuffour and Abedi Ayew to Elizabeth Addo.", people: "Board" },
  { slug: "legends", title: "PFAG Legends", section: "About", summary: "Former professionals who stay part of the union: events, community work and mentoring the next generation. Photos from PFAG Legends events.", people: "Legends" },
  { slug: "organisational-chart", title: "Organisational chart", section: "About", summary: "The PFAG secretariat: management, legal, player relations, education, communications and administration.", people: "Staff" },
  { slug: "ten-reasons-to-join", title: "Ten reasons to join PFAG", section: "About", summary: "From FIFPRO membership to contract support and career advice: why players join." },
  { slug: "out-of-contract-training", title: "Out-of-Contract Training Program", section: "Programs", summary: "Free agents train together under qualified coaches so they stay ready for the next contract." },
  { slug: "coaching-and-development", title: "Coaching and development", section: "Programs", summary: "Support for members moving into coaching courses and mentoring roles." },
  { slug: "football-for-wash", title: "Football for WASH", section: "Programs", summary: "PFAG's community program on water, sanitation and hygiene through football." },
  { slug: "world-coaches", title: "World Coaches", section: "Programs", summary: "PFAG's coaching education partnership." },
];
