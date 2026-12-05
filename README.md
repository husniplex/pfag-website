# PFAG website

The new website for the Professional Footballers' Association of Ghana: news, membership,
a public PDF flipbook library, the Ask PFAG assistant, and an easy publishing studio.

| Part | Technology | Where it runs |
|---|---|---|
| Website | Next.js 16 (React) | Vercel |
| Publishing studio | Sanity, at `/studio` | Vercel + Sanity cloud |
| Ask PFAG assistant | Claude (Anthropic API) | Vercel (`/api/ask`) |
| Member checks and applications | PHP member API | Namecheap, next to the PFAG App database |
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
4. Invite the team under **Members** and pick a role for each person:
   - **Administrator**: Husni. Manages settings, users and everything else.
   - **Editor**: can create, edit and publish any post, document or setting.
   - **Contributor**: writes drafts and uploads media; an Editor publishes them.
     (Role names depend on the Sanity plan; the free plan has Administrator and Editor.)
5. Publishers sign in at `https://<your-domain>/studio`.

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

### 6. Deploy on Vercel and point the domain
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
components/          Hero, flipbook, assistant, join form, etc.
lib/                 Content loading, sample content, retrieval, member API client
sanity/              CMS schema (posts, library documents, site settings)
php/member-api/      PHP API for the Namecheap host
scripts/             WordPress migration, PDF.js worker copy
```
