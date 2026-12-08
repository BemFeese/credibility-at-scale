# Credibility at Scale — Official Book Website

The official website for *Credibility at Scale: The Institutional Foundations of
Development Finance* by **Barth T. Feese**.

The site pairs a server-rendered public frontend with a small custom CMS, so the
author can update the book page, chapters, insights, author profile and retailer
links without editing code. It is built with Next.js 15 (App Router), React 19,
TypeScript, Tailwind CSS, SQLite and Drizzle ORM, with Nodemailer for enquiry and
newsletter email.

A read-only preview runs at <https://credibility-at-scale-preview.vercel.app>.
The preview uses an in-memory database, blocks `/admin` and does not send real
email. The production site has not launched, and the site stays `noindex` until
the author approves launch.

## Screenshots

| Desktop | |
| --- | --- |
| ![Home page](docs/screenshots/home.jpg) | ![Book page with synopsis and chapter outline](docs/screenshots/book.jpg) |
| ![Author page with photograph and biography](docs/screenshots/author.jpg) | ![Insights and media page](docs/screenshots/insights.jpg) |
| ![Buy and contact page with three purchase routes](docs/screenshots/buy-contact.jpg) | ![Home page at mobile width](docs/screenshots/home-mobile.jpg) |

| Mobile — Book | Mobile — Author |
| --- | --- |
| ![Book page at mobile width](docs/screenshots/book-mobile.jpg) | ![Author page at mobile width](docs/screenshots/author-mobile.jpg) |

## What is in the site

**Public pages**

- Home, book, author, insights, buy/contact, privacy and newsletter status
- Per-page metadata, Open Graph tags, sitemap, robots rules and JSON-LD
- Contact form with server-side validation and email delivery
- Newsletter sign-up with double opt-in and one-click unsubscribe

**Admin CMS** (`/admin`)

- Session-based authentication with `admin` and `editor` roles
- Edit the book, chapters, author profile, insights, retailers and social links
- Media library with image uploads and generated derivatives
- Enquiries inbox and subscriber list with CSV export
- Settings for SEO, analytics and email routing
- Audit log of admin changes

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15.5 (App Router), React 19 |
| Language | TypeScript 5.9 |
| Styling | Tailwind CSS 4 |
| Database | SQLite via `better-sqlite3`, Drizzle ORM |
| Email | Nodemailer (SMTP) |
| Validation | Zod |
| Runtime | Node.js 20+ |

## Getting started

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and set at least:

- `SITE_URL` — `http://localhost:3000` for local work
- `SESSION_SECRET` — 32+ random characters, for example:
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Then create and seed the database and add an administrator:

```bash
npm run db:migrate
npm run db:seed
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD="choose-a-strong-password" npm run admin:create -- --role admin
npm run dev
```

The site runs at <http://localhost:3000> and the CMS at
<http://localhost:3000/admin>.

Email is optional in development. With `SMTP_HOST` and `SMTP_FROM` blank,
enquiries are still stored in the database and the newsletter form stays hidden.
To test locally, point `SMTP_HOST=127.0.0.1` and `SMTP_PORT=2525` at any local
SMTP catcher.

## Environment variables

`.env.example` documents every setting. The important ones:

| Variable | Purpose |
|---|---|
| `SITE_URL` | Canonical origin, no trailing slash |
| `SITE_ENV` | `development` or `production` |
| `SITE_INDEXABLE` | Search-engine indexing; defaults to `false` |
| `DATABASE_PATH` | SQLite file, default `./storage/dev.db` |
| `MEDIA_DIR` | Uploaded media root, default `./storage/media` |
| `SESSION_SECRET` | Session token pepper; required in production |
| `SMTP_*`, `ENQUIRY_TO` | Outgoing email and enquiry inbox |
| `ANALYTICS_*` | Optional analytics provider and ID |
| `TURNSTILE_*` | Optional Cloudflare Turnstile keys |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used once by `db:seed` / `admin:create` |

Never commit `.env.local` or any real key. `.gitignore` excludes `.env*` except
`.env.example`, plus `storage/` and build output.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run db:migrate` | Apply Drizzle migrations |
| `npm run db:seed` | Seed the book, author and settings |
| `npm run db:verify` | Check tables and seeded rows |
| `npm run db:reset` | Drop and rebuild the local database |
| `npm run admin:create` | Create an admin or editor account |

## Project structure

```
app/
  (public)/      public pages and server actions
  admin/         dashboard, login and admin actions
  api/           health and media routes
  newsletter/    confirm and unsubscribe routes
components/      public, admin and UI components
lib/             auth, config, content, db, email, media, seo
public/fonts/    self-hosted Inter and Source Serif 4 (OFL)
design/          design tokens
deploy/          Dockerfile, Compose stack, Caddy config and backup units
scripts/         database, seed and admin utilities
```

Uploaded media and the SQLite database live under `storage/` at runtime and are
not part of the repository.

## Self-hosting

`deploy/` contains a Docker Compose setup: a Next.js standalone container,
Caddy for automatic TLS, a migration job and a nightly SQLite + media backup.
Copy `deploy/env.production.example` to `deploy/.env`, fill in the values, then
follow the comments in `deploy/docker-compose.yml`.

Keep `SITE_INDEXABLE=false` until the content, contact routing and launch
checklist are approved.

## Content and rights

The book text, cover artwork, author photograph and biography are the property
of the author. This repository publishes the site code; it does not grant rights
to reuse the book's content or images. Replace them with your own material if
you fork the project.

## Contact

Website: <https://credibilityatscale.com> (not yet live)

For questions about the code, open an issue on this repository.
