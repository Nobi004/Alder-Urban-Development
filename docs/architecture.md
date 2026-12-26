# Architecture

What the code does today, checked on 2026-12-26. Unknowns are
marked **TBD**. Known bugs are in [progress.md](progress.md). The original
design and its reasons are in
[admin-panel-architecture.md](admin-panel-architecture.md).

## Overview

```
browser
  ├─ /en, /ar        → Next.js public site ─┐ server-side fetch
  ├─ /admin          → Next.js admin UI ────┤ (FASTAPI_INTERNAL_URL)
  └─ /api/v1/*       → Next.js rewrite ─────┤ (FASTAPI_URL)
                                            ▼
                                    FastAPI /api/v1
                                            ├─ main database (content, users, audit)
                                            ├─ stock tables
                                            ├─ media files on disk
                                            └─ Groq API (AI assist)

FastAPI ── POST /api/revalidate ──▶ Next.js   (after a content change)
```

| Part | Technology |
| --- | --- |
| Frontend | Next.js 16.5, React 19, TypeScript, Tailwind CSS 4, next-intl 4 |
| Motion | GSAP with ScrollTrigger; Lenis for desktop smooth scroll |
| Rich text | TipTap 3 (admin content blocks) |
| Backend | FastAPI, SQLAlchemy 2, Pydantic 2 |
| Database | SQLite by default; PostgreSQL through `DATABASE_URL` |
| AI | Groq, model `llama-3.1-8b-instant` |

## Public site

- `src/proxy.ts` handles locales. `/` always redirects to `/en`. The browser
  language and cookies are not used.
- `src/app/[locale]/layout.tsx` is a root layout: there is no `src/app/layout.tsx`.
  It sets `lang` and `dir`.
- Public pages: the homepage, one page per sector
  (`src/app/[locale]/sectors/`, all built by `src/components/sectors/SectorPage.tsx`),
  `about`, `news` and `news/[slug]`, `careers` and `careers/[id]`, `contact`, `privacy`
  and `terms`. Their shared parts are in `src/components/pages/`.
  The homepage: hero, introduction, scroll film, three sector scenes
  (food, hospitality, fuel), why Alder, news, careers, contact. Any other path under a
  locale gives a localized 404. An unknown article or role shows the same page with
  `noindex`, but with status 200.
- `robots.ts` and `sitemap.ts` generate `/robots.txt` and `/sitemap.xml`. The sitemap is
  built on request, so it lists the articles and roles of the moment.

### The scroll film

`src/components/journey/JourneyFilm.tsx` is a sticky stage with six filmed shots.
Scrolling wipes each shot over the one before; the shot on screen plays in real
time. A shot and the next one load when a visitor stays on it for a moment, and
phones get a tall version. Stills lie underneath, and replace the film with
reduced motion or without JavaScript.

`scripts/build-footage.mjs` makes every file in `public/media/footage/` from the
original clips, with one colour treatment. Before that, `scripts/brand-footage/`
puts the Alder colours and logo on five of them. The originals are not in the
repository: `public/media/ASSET-LICENSES.md` lists where they come from.

### Where content comes from

| Section | Source | When nothing is published or the backend is off |
| --- | --- | --- |
| Hero, introduction, sector scenes | Published `content_blocks` | `messages/*.json` and `src/lib/demo/` |
| News, careers, contact details | Published entries | `src/lib/demo/` while `DEMO_CONTENT` is on, else hidden |
| Privacy, terms | Saved legal text | `src/lib/demo/legal.ts`, marked as a draft, while `DEMO_CONTENT` is on, else a short note |
| About, and the texts on Careers and Contact | `messages/*.json` only | Sample parts are hidden when `DEMO_CONTENT` is off |
| Figures, office hours | `src/lib/demo/` only | Hidden |
| Why Alder | `messages/*.json` only | Same |
| Navigation | `primaryNav` in `src/lib/config/site.ts` | Same |

Not used by the public site, although the admin panel can edit them: nav items
and site settings.

Texts from the admin editors are plain text. `src/lib/content/text.ts` reads empty lines
as paragraphs, `## ` as a heading and `- ` as a list item. HTML is shown as typed.

Reads go through `src/lib/api/repository.ts` with `cache: "no-store"`.

## Admin UI

- `src/app/admin/login/` and `src/app/admin/(panel)/` are separate root layouts.
- Sections: dashboard, settings, nav, content, media, users, news, careers,
  contact, legal, audit. Stock has no UI.
- Pages are Server Components that load data with `adminFetch`. Editors are
  Client Components that call `/api/v1/*`.
- Panel pages export `instant = false` because they read cookies.
- With `NEXT_PUBLIC_ADMIN_DEV_MODE=true` outside a production build, the UI skips
  sign-in and uses a mock admin. The backend still enforces its own checks.

## Auth and permissions

1. Login checks a bcrypt hash and sets a JWT in the httpOnly `alder_session`
   cookie. It lasts 8 hours by default. There is no refresh token. Failed sign-ins
   are counted in the audit log over 10 minutes; past the limit the answer is 429
   (`backend/app/services/login_throttle.py`).
2. `src/proxy.ts` redirects `/admin/*` to the login page if the cookie is missing.
3. The panel layout checks the session with `GET /auth/me`.
4. FastAPI authorises each request. This is the only real security check. A changed
   password ends every session of that user; signing out ends that session
   (`revoked_tokens`).

The visitor's address in the audit log and the sign-in limit comes from
`X-Forwarded-For` only when the caller is listed in `TRUSTED_PROXIES`, or proves with
`REVALIDATE_SECRET` that it is our Next.js server. Only the sign-in and sign-out routes
send that; other `/api/v1/*` calls through Vercel are logged with Vercel's address.

| Guard | Meaning |
| --- | --- |
| `require_role("super_admin")` | Users, audit log, AI settings, content version list |
| `require_scope(entity, action)` | Needs a matching `user_scopes` row. `super_admin` bypasses it. |

Actions are `view`, `edit`, `publish` and `delete`. Changing `status`, creating
something as published, or restoring a version with a different status needs
`publish` as well as `edit` (`ensure_can_publish`).

Open `GET` routes for content, news and careers return published rows only,
unless the caller has the `view` scope (`can_view_drafts`).

## API

All paths are under `/api/v1`. "Open" means no sign-in is needed.

| Resource | Read | Write |
| --- | --- | --- |
| `/health` | Open | n/a |
| `/auth` | `/me`: session | `/login`, `/logout`: open |
| `/content` | Open: published only. Drafts need the `view` scope | `content_blocks` scope |
| `/news`, `/careers` | Open: published only. Drafts need the `view` scope | `news`, `careers` scope |
| `/nav`, `/media`, `/contact`, `/legal/{privacy,terms}` | Open | Scope of the same name |
| `/uploads` | n/a | `media` scope |
| `/settings/site` | `site_settings` scope | `site_settings` scope |
| `/users`, `/audit` | `super_admin` | `/users`: `super_admin` |
| `/ai` | `/providers`: open | `/assist`, `/qa`: `content_blocks` scope; `/settings`: `super_admin` |
| `/stock` | `stock` scope | `stock` scope |

## Data

**Main tables** (`backend/app/db/models.py`): `users`, `user_scopes`, `revoked_tokens`,
`audit_logs`, `site_settings`, `nav_items`, `content_blocks`,
`content_versions`, `media`, `news`, `careers`, `contact`, `legal`.

**Stock tables** (`backend/app/ops/models.py`): `stock_items`,
`stock_locations`, `stock_movements`, `stock_adjustments`. With the default
SQLite URL they live in a separate `alder_ops.db`. With PostgreSQL they use the
same database as everything else.

- `audit_logs` and `content_versions` are append-only through SQLAlchemy
  listeners. PostgreSQL triggers also protect `audit_logs`.
- Content writes add audit rows in the same transaction. Stock uses its own
  session, so its audit rows are committed right after the stock change, not in
  one transaction.
- There is no migration tool. Outside production, startup creates tables and adds
  missing SQLite columns. In production, `python -m app.db.bootstrap init`
  creates the main tables; it never alters existing ones. Run it again after an
  update that adds a table: production does not start without `revoked_tokens`.

## Media

- Uploads are JPG, PNG, WebP, GIF, ICO or AVIF, and the content must match the name.
  SVG is refused, because it can carry scripts.
- Replacing a file gives it a new URL. References in news, content blocks, settings,
  legal texts and nav are changed with it.
- Uploads are written to `MEDIA_DIR`, by default `public/media/`, and their URLs
  are `/media/...`, which Next.js serves from its own `public/` folder.
- This works when both apps share a disk. With the frontend on Vercel and the
  backend elsewhere, uploaded files would not be there. The solution is **TBD**.
- The site's own footage in `public/media/` is stored with Git LFS.

## Revalidation

After a content change, FastAPI posts a secret and a list of paths to
`/api/revalidate`, which calls `revalidatePath`. Failures are only logged. If
`REVALIDATE_SECRET` is not set in Next.js, the endpoint returns 503.

## Configuration

Variables are documented in `.env.example` (frontend) and `backend/.env.example`
(backend). `REVALIDATE_SECRET` must match on both sides. In production the
backend refuses to start with a missing, placeholder or short `JWT_SECRET`, or with
`COOKIE_SECURE=false`. An unknown `ENVIRONMENT` also stops it. Outside production a
missing secret is replaced by a random one, kept in `backend/.env.dev-jwt-secret`.

The key that encrypts the stored Groq API key is derived from `JWT_SECRET`, so
changing `JWT_SECRET` makes the stored key unreadable.

## Checks

- `npm run check`: lint, typecheck, backend tests, build, route checks.
- CI (`.github/workflows/ci.yml`) runs the same steps in two jobs, on pull
  requests and on pushes to `main`.
- `backend/scripts/smoke_e2e.py` tests both apps together. It is run by hand.

## Deployment

| Part | State |
| --- | --- |
| Frontend | Vercel, configured in `vercel.json` |
| Backend host | **TBD** |
| Production database | **TBD** (the code supports PostgreSQL) |
| Upload storage | **TBD** |
| Backups | **TBD** (no script exists) |
| Production domain | **TBD** |
| Monitoring | **TBD** |

See [decisions.md](decisions.md) for the VPS plan.
