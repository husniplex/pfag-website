# PFAG website

The new website for the Professional Footballers' Association of Ghana: news, membership,
a public PDF flipbook library, the Ask PFAG assistant, and an easy publishing studio.

| Part | Technology | Where it runs |
|---|---|---|
| Website | Next.js 16 (React) | Vercel |
| Publishing studio | Sanity, at `/studio` | Vercel + Sanity cloud |
| Ask PFAG assistant | Claude (Anthropic API) | Vercel (`/api/ask`) |
| Database: players, staff, applications, messages | PostgreSQL (Neon) | Vercel Storage |
| Player area (logins, membership card) | Next.js at `/players` | Vercel |
| Staff area (logins, players, inbox) | Next.js at `/staff` | Vercel |
| Flipbooks | PDF.js, rendered in the browser | Visitor's browser |

Until Sanity, Claude and the database are connected, the site runs on built-in sample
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

### 4. The website database (players, staff, applications, messages)
The site has its own PostgreSQL database. It does not use the PFAG App.

1. In Vercel, open the project, go to **Storage > Create Database**, pick **Neon** (the free plan is
   enough) and connect it to this project for Production, Preview and Development. Vercel adds
   `DATABASE_URL` by itself.
2. Set `SESSION_SECRET` (from `openssl rand -hex 32`), `STAFF_SETUP_CODE` (any long code you keep
   private) and `NEXT_PUBLIC_SITE_URL`, then redeploy.
3. That's all: the tables are created the first time the site uses the database.

What it holds:

| Table | What's in it |
|---|---|
| `players` | Registered players: name, contact details, category, club, position, status and their login |
| `staff` | Staff accounts and roles |
| `applications` | Membership forms sent from the website |
| `messages`, `replies` | Contact page messages and the team's replies |
| `player_resets`, `upload_chunks` | Short-lived password-reset links and pieces of big uploads |

To look at or back up the data, use the Neon dashboard (Vercel > Storage > your database > Open in Neon).

### 5. Player accounts

Players sign in at `https://<your-domain>/players` (linked as "Player login" in the footer and the
Membership menu) with their **email or phone number** and a password.

- **Sign up:** a player registers at `/players/register`. The account starts as *Waiting for approval*;
  they can sign in and see that. The membership team approves it under **Staff area > Players**.
- **Added by the team:** in **Players > Add a player**, or with **Approve and create player account** on a
  membership application. The site shows a temporary password to give the player; they choose their own
  when they first sign in.
- **Import:** **Players > Import from Excel** takes a CSV (Excel: *File > Save As > CSV UTF-8*) with columns
  such as First name, Surname, Phone, Email, Date of birth, Category, Club, Position. Imported players have
  no password yet: they use "Forgot your password?" (needs an email and the email settings) or the team
  gives them a temporary one from their page.
- **What players see:** a membership card with their PFAG number (for example `PFAG-00012`), their details,
  and links to message the team. They can update their email, phone, club, position and country, and
  change their password. Name, date of birth and category are changed by the team.
- **Switching off:** setting a player to *Switched off* signs them out at once and stops them signing in.
- **Download:** **Download all (Excel)** or tick players and download just those.

### 6. Email (optional)
Staff email replies, player password resets and "your account is approved" emails go out through any
SMTP mailbox, for example `membership@pfag.com.gh` on Namecheap Private Email (`mail.privateemail.com`,
port 465). Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` and optionally
`MAIL_FROM_NAME` and `MAIL_REPLY_TO` on Vercel. Without them, everything else still works: staff log
WhatsApp, text and call replies, and players who forget their password ask the team for a temporary one.

### 7. Staff area: logins for administrators, content creators and the membership team

Everyone signs in at `https://<your-domain>/staff` (also linked as "Staff login" in the footer).

| Role | Can do |
|---|---|
| Administrator | Everything below, plus create staff accounts, set roles, switch accounts off and reset passwords |
| Content creator | Publish news stories (with photo, schedule and YouTube video), photo albums, videos and PDF resources (newsletters, reports, forms). They can edit or delete what they added; administrators can change anything |
| Membership team | Approve, add, edit, import and download registered players. See new membership applications, download them for Excel, print or save one as a PDF, set a status, turn one into a player account, and reply by email, WhatsApp, text or a logged call. The same for messages sent from the Contact page, which shows whether the sender is a registered player |

A person can have more than one role.

**Set up (once):**
1. Do step 4 (database) and, if you want email, step 6. Also set `SANITY_API_WRITE_TOKEN` (step 1).
2. Open `/staff`. With no accounts yet it shows the setup page: enter the setup code and create the
   first administrator. After that the setup page is switched off.
3. In **Staff accounts**, add each person with their roles and a temporary password, and give them the
   password in person or by phone. They choose their own password when they first sign in.

**Security notes:** passwords (staff and players) are hashed with scrypt and only the hash is stored.
Five wrong passwords lock an account for 15 minutes, and sign-in, sign-up and reset requests are rate
limited. Staff sessions last 12 hours; players can stay signed in for 30 days on their own device.
Switching an account off, changing staff roles or resetting a password signs that person out straight
away. Password-reset links work once, for one hour. The site always keeps at least one active
administrator. Downloads are protected against spreadsheet formula injection.

**Big files:** Vercel accepts about 4.5 MB per request, so photos are resized in the browser and PDFs
are sent in 3.5 MB pieces, put back together in the database and then sent to Sanity.

### 8. Deploy on Vercel and point the domain
1. Import this GitHub repository at [vercel.com/new](https://vercel.com/new) and add the
   environment variables from `.env.example`.
2. In Vercel, add the domain `pfag.com.gh` and `www.pfag.com.gh` (www redirects to pfag.com.gh).
3. DNS for pfag.com.gh is on the Namecheap hosting (nameservers `dns1/dns2.namecheaphosting.com`),
   so change it in **cPanel > Zone Editor**.
4. First keep WordPress reachable on its own address: in **cPanel > Domains**, add
   `old.pfag.com.gh` pointing at the same folder as the main site (usually `public_html`), and run
   **SSL/TLS Status > Run AutoSSL**. Then set `WP_BASE_URL=https://old.pfag.com.gh` on Vercel and
   redeploy. Old links to `/wp-content/uploads/...` keep working through the new site.
5. Check the `MX` record. If it points at `pfag.com.gh` itself, first make sure an `A` record for
   `mail` points at the hosting IP and change the MX to `mail.pfag.com.gh`, so email keeps working.
6. Change the `A` record for `@` to the IP Vercel shows (`216.198.79.1`), delete any `AAAA` for `@`,
   and change `www` to a `CNAME` with the value Vercel shows. Leave MX, mail, TXT and other records alone.
7. When Vercel shows "Valid Configuration", set `NEXT_PUBLIC_SITE_URL=https://pfag.com.gh`, add
   `https://pfag.com.gh` to the Sanity CORS origins, and redeploy.
8. Keep the Namecheap hosting until no stories link to the old files.

## Ghana Premier League fixtures

The Fixtures box on the home page shows the next five GPL matches and the last three results.

- **Live (recommended):** create a free account at [API-Football](https://dashboard.api-football.com), then add `FOOTBALL_API_KEY` in Vercel. The free plan allows 100 calls a day; the site refreshes fixtures every 30 minutes, which uses about 96. Check the Ghana Premier League id in the API-Football dashboard and set `GPL_LEAGUE_ID` if it is not 570.
- **Manual:** without a key, publishers can add matches in the Studio under **GPL fixtures (manual)**, and type in scores after each game.

## Project layout

```
app/(site)/          Public pages: home, news, library, membership, ask
app/studio/          Sanity Studio for publishers
app/api/ask          Ask PFAG assistant (Claude)
app/api/membership   Membership applications -> database
app/api/contact      Contact page messages -> database
app/players/         Player area: sign-up, sign-in, membership card, my details, password reset
app/staff/           Staff area: sign-in, publishing, players, applications and messages inbox
app/api/staff/upload Staff photo and PDF uploads into Sanity
components/          Hero, flipbook, assistant, join form, etc.
lib/                 Content loading, sample content, retrieval, database (db.ts, players/, staff/, inbox.ts)
sanity/              CMS schema (posts, library documents, site settings)
scripts/             WordPress migration, PDF.js worker copy
```
