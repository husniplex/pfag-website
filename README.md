# PFAG website

The new website for the Professional Footballers' Association of Ghana: news, membership,
a public PDF flipbook library, the Ask PFAG assistant, and an easy publishing studio.

| Part | Technology | Where it runs |
|---|---|---|
| Website | Next.js 16 (React) | Vercel |
| Publishing studio | Sanity, at `/studio` | Vercel + Sanity cloud |
| Ask PFAG assistant | Claude (Anthropic API) | Vercel (`/api/ask`) |
| Member checks and applications | PHP member API | Namecheap, next to the PFAG App database |
| Staff area (logins, inbox) | Next.js at `/staff`, accounts in MySQL via the member API | Vercel + Namecheap |
| Flipbooks | PDF.js, rendered in the browser | Visitor's browser |
| Listen in Ghanaian languages | Khaya AI translation and voices (Claude for Hausa) | Vercel (`/api/listen`) |

Until Sanity, Claude and the member API are connected, the site runs on built-in sample
content (`lib/sample.ts`) so it can be previewed straight away.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in what you have; everything is optional
npm run dev                  # http://localhost:3000
```

## Go live, step by step

### 1. Sanity (publishing)
1. Create a free account at [sanity.io](https://www.sanity.io) and a project named "PFAG".
2. Put its project ID in `NEXT_PUBLIC_SANITY_PROJECT_ID` (locally and on Vercel).
3. In the project's **API > CORS origins**, add `http://localhost:3000` and the live
   domain (e.g. `https://pfag.com.gh`), with credentials allowed.
4. Under **Members**, invite only Husni (Administrator). Everyone else publishes from the
   staff area (`/staff`, see below), so they don't need Sanity accounts.
5. Administrators can still use the full Studio at `https://<your-domain>/studio` for site
   settings, About pages, people, events and fixtures.
6. Under **API > Tokens**, add a token with **Editor** permission and set it as
   `SANITY_API_WRITE_TOKEN` on Vercel. The staff area publishes with it.

What publishers can do in the Studio:
- **News posts**: title, category, summary, photo, body with images and YouTube videos.
  A future publish date schedules a post.
- **Resource library**: upload a PDF; it appears on the site as a flipbook for everyone,
  with Listen (read aloud), Download and any linked videos.
- **Site settings**: phone, email, address, social links and featured videos.

Changes appear on the site within about a minute.

### 2. Import the old WordPress posts
```bash
npm run migrate:wordpress
npx sanity dataset import migration/posts.ndjson production
```
Old links such as `/index.php/<post-slug>` redirect to `/news/<post-slug>`.

### 3. Ask PFAG (Claude)
1. Create an API key at [console.anthropic.com](https://console.anthropic.com) and set a
   monthly spend limit there.
2. Set `ANTHROPIC_API_KEY` on Vercel.

The assistant answers from PFAG news and library documents only, links its sources,
routes personal or sensitive issues to a PFAG officer, and is rate limited per visitor.
It uses `claude-opus-5-5` at low effort by default; `ASK_MODEL` and `ASK_EFFORT` change that.

### 4. Listen in Ghanaian languages (Khaya AI)
Every document's **Listen** button has a language picker: English, Twi, Ga, Dagbani, Hausa
and Ewe. The site translates each page from English and reads it with
[Khaya AI](https://www.khaya.ai) voices, which are trained on native Ghanaian speakers,
at a slightly slower, relaxed pace. The pages turn by themselves as it reads, and the
translated words show under the toolbar.

1. Subscribe at [khaya.ai/pricing](https://www.khaya.ai/pricing) (voices need the
   Standard plan) and copy the API key.
2. Set `KHAYA_API_KEY` on Vercel. Hausa also needs `ANTHROPIC_API_KEY`, because Khaya
   doesn't translate English into Hausa; Claude does that part.
3. Optional: `LISTEN_VOICE` picks the voice (`male_low`, `male_high` or `female`).

Each read-aloud piece is kept by Vercel's CDN for a year, so a page costs a Khaya call
only the first time anyone listens to it in each language. Translations are machine-made:
ask a native speaker to check a few pages per language. Scanned PDFs without a text layer
have nothing to read. Without a key, Listen reads English with the visitor's own device
voice and the other languages show as "coming soon".

### 5. Member API on Namecheap
See [`php/member-api/README.md`](php/member-api/README.md). It connects the site to the
PFAG App's members database without changing the app, then set `MEMBER_API_URL` and
`MEMBER_API_KEY` on Vercel.

### 6. Staff area: logins for administrators, content creators and the membership team

Everyone signs in at `https://<your-domain>/staff` (also linked as "Staff login" in the footer).

| Role | Can do |
|---|---|
| Administrator | Everything below, plus create staff accounts, set roles, switch accounts off and reset passwords |
| Content creator | Publish news stories (with photo, schedule and YouTube video), photo albums, videos and PDF resources (newsletters, reports, forms). They can edit or delete what they added; administrators can change anything |
| Membership team | See new membership applications, download them for Excel (new ones, or ticked ones), print or save one as a PDF, set a status, and reply by email, WhatsApp, text or a logged call. The same for messages sent from the new Contact page, which shows whether the sender is in the members list |

A person can have more than one role.

**Set up (once):**
1. Update the member API on Namecheap with the new `index.php` from `php/member-api/`, and add the
   `mail` and `upload_max_mb` settings from `config.sample.php` to your `config.php`. The API creates
   its new tables (`pfag_web_staff`, `pfag_web_messages`, `pfag_web_replies`) by itself.
2. Email replies are sent by the Namecheap server from the `mail.from` mailbox (for example
   `membership@pfag.com.gh`; create it in cPanel > Email Accounts). Replies from people land in that
   mailbox. Leave `from` empty to switch email off; WhatsApp, text and call logging still work.
3. On Vercel, set `STAFF_SESSION_SECRET` and `STAFF_SETUP_CODE` (each from `openssl rand -hex 32`)
   and `SANITY_API_WRITE_TOKEN`, then redeploy.
4. Open `/staff`. With no accounts yet it shows the setup page: enter the setup code and create the
   first administrator. After that the setup page is switched off.
5. In **Staff accounts**, add each person with their roles and a temporary password, and give them the
   password in person or by phone. They choose their own password when they first sign in.

**Security notes:** passwords are hashed with bcrypt on the Namecheap server and never stored on
Vercel. Five wrong passwords lock an account for 15 minutes. Sessions last 12 hours. Switching an
account off, changing its roles or resetting its password signs that person out straight away. The
site always keeps at least one active administrator. Downloads are protected against spreadsheet
formula injection.

**Big files:** Vercel accepts about 4.5 MB per request, so photos are resized in the browser and PDFs
are sent in 3.5 MB pieces through the member API, which puts them back together before they go to
Sanity. PHP's `post_max_size` on Namecheap must be at least 4M (the default is usually higher).

### 7. Deploy on Vercel and point the domain
1. Import this GitHub repository at [vercel.com/new](https://vercel.com/new) and add the
   environment variables from `.env.example`.
2. In Vercel, add the domain `pfag.com.gh` and `www.pfag.com.gh`.
3. In Namecheap DNS, change the records Vercel shows (an `A` record for `@` and a
   `CNAME` for `www`). Keep the old site's files on Namecheap until the new site is checked.
4. Keep a hostname for the member API on Namecheap, for example `api.pfag.com.gh`.

## Ghana Premier League fixtures

The Fixtures box on the home page shows the next five GPL matches and the last three results.

- **Live (recommended):** create a free account at [API-Football](https://dashboard.api-football.com), then add `FOOTBALL_API_KEY` in Vercel. The free plan allows 100 calls a day; the site refreshes fixtures every 30 minutes, which uses about 96. Check the Ghana Premier League id in the API-Football dashboard and set `GPL_LEAGUE_ID` if it is not 570.
- **Manual:** without a key, publishers can add matches in the Studio under **GPL fixtures (manual)**, and type in scores after each game.

## Project layout

```
app/(site)/          Public pages: home, news, library, membership, ask
app/studio/          Sanity Studio for publishers
app/api/ask          Ask PFAG assistant (Claude)
app/api/membership   Membership applications -> member API
app/api/contact      Contact page messages -> member API
app/staff/           Staff area: sign-in, content publishing, applications and messages inbox
app/api/staff/upload Staff photo and PDF uploads into Sanity
components/          Hero, flipbook, assistant, join form, etc.
lib/                 Content loading, sample content, retrieval, member API client
sanity/              CMS schema (posts, library documents, site settings)
php/member-api/      PHP API for the Namecheap host
scripts/             WordPress migration, PDF.js worker copy
```
