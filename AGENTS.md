<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Alder Urban Development: agent guide

## Purpose

A bilingual (English and Arabic) corporate website for Alder Urban Development,
plus a staff admin panel that edits its content. One repository, two apps:

- **Frontend:** Next.js 16 (App Router). Serves the public site at `/en` and
  `/ar`, and the admin UI at `/admin`.
- **Backend:** FastAPI in `backend/`. Owns auth, permissions, content and the
  audit log. All routes are under `/api/v1`.

## Read first

| File | Use it for |
| --- | --- |
| [docs/progress.md](docs/progress.md) | Current state, known bugs, next steps. **Start here.** |
| [docs/architecture.md](docs/architecture.md) | How the parts fit together |
| [docs/requirements.md](docs/requirements.md) | What the product must do, and what is TBD |
| [docs/decisions.md](docs/decisions.md) | Decisions already made. Do not reverse them silently. |
| [docs/admin-panel-architecture.md](docs/admin-panel-architecture.md) | Original admin design. Where it disagrees with the code, the code wins. |
| [docs/vercel-cicd.md](docs/vercel-cicd.md) | Vercel and CI setup |
| [docs/animation-plan.md](docs/animation-plan.md) | Approved animation plan and its status |
| [docs/site-architecture-plan.md](docs/site-architecture-plan.md), [docs/video-motion-plan.md](docs/video-motion-plan.md) | Older plans for pages and motion. Mostly not built yet. |

To add a new admin-managed content type, follow
[.claude/skills/add-admin-resource/SKILL.md](.claude/skills/add-admin-resource/SKILL.md).

## Code map

| Path | What is there |
| --- | --- |
| `src/proxy.ts` | Locale routing and the `/admin` cookie check (Next 16 name for middleware) |
| `src/app/[locale]/` | Public site root layout, homepage, `sectors/`, company and legal pages, localized 404 |
| `src/app/admin/` | Admin UI. `login/` and `(panel)/` are separate root layouts. |
| `src/app/api/` | Revalidate webhook, login and logout proxies |
| `src/components/admin/` | Admin editors and navigation |
| `src/components/sections/` | Homepage sections |
| `src/components/pages/` | Parts of the About, News, Careers, Contact and legal pages |
| `src/components/sectors/` | The sector pages: one template and its parts |
| `src/lib/api/` | Public site reads from the backend |
| `src/lib/content/` | What public pages show: published, then demo, then hidden |
| `src/lib/demo/` | Demo content |
| `src/lib/admin/` | Admin API client, session, TypeScript copies of API schemas |
| `src/lib/config/site.ts` | Public navigation and media slots |
| `src/lib/motion/` | The only place that imports GSAP |
| `src/components/motion/` | Reusable effects: split text, ribbon, cursor light, smooth scroll |
| `src/components/journey/` | The scroll film on the homepage: six filmed shots |
| `src/styles/tokens.css` | Design tokens |
| `src/styles/motion.css` | First-paint entrance animations |
| `messages/en.json`, `messages/ar.json` | Public site copy |
| `backend/app/main.py` | App factory and router registration |
| `backend/app/api/routes/` | One file per resource |
| `backend/app/api/deps.py` | `require_role`, `require_scope` |
| `backend/app/api/schemas.py` | Pydantic request and response models |
| `backend/app/db/models.py` | Main database tables |
| `backend/app/services/` | `log_action` (audit), `notify_next_revalidate` |
| `backend/app/ai/`, `backend/app/ops/` | AI assist, stock management |
| `backend/tests/` | Backend tests |
| `tests/motion/` | Browser tests of the public site. The frontend has no unit tests. |
| `scripts/` | `check.mjs` (full gate), `verify-routes.mjs` (route checks), `build-footage.mjs` (cuts and grades the filmed clips), `brand-footage/` (puts the Alder look on them) |
| `deploy/` | Untested templates for a future VPS |

## Commands

Run from the repository root unless a `cd` is shown.

```bash
# Setup
npm ci
cd backend && python -m pip install -r requirements.txt

# Run the frontend: http://localhost:3000
npm run dev

# Run the backend: http://127.0.0.1:8000
cd backend && python -m app.db.bootstrap init
cd backend && python -m app.db.bootstrap create-user --email you@example.com --name "You" --role super_admin
cd backend && python -m uvicorn app.main:app --reload --port 8000

# Full gate: lint, typecheck, backend tests, build, route checks
npm run check

# Single steps
npm run lint
npm run typecheck
npm run build
npm run verify                                        # needs a build first
npm run test:motion                                   # browser tests; needs a build and Google Chrome
npm run measure                                       # page speed; needs a build, run it alone
cd backend && python -m pytest
cd backend && python -m pytest tests/test_nav.py      # one file
```

`npm run check` uses `backend/.venv` if it exists, otherwise the system Python.
It does not need a running backend.

## Working loop

1. Read `docs/progress.md`.
2. Explore the code the task touches.
3. Plan the change.
4. Make one small change.
5. Run `npm run check`.
6. If it fails, fix the cause and run it again. Stop after 3 failed tries and
   report what you found.
7. Never weaken tests: do not delete, skip or loosen a test to make it pass.
8. Review the diff.
9. Update `docs/progress.md`.

Do not commit or push unless asked.

## Rules

**Scope**

- Keep changes small. Do not mix refactors or file moves into other work.
- Never commit secrets, `.env` files (except `.env.example`) or `backend/*.db`.

**Content**

- Do not invent company facts: no addresses, phone numbers, dates, statistics
  or claims. Mark unknowns TBD. The one exception is demo content in
  `src/lib/demo/`, shown only while `DEMO_CONTENT` is on
  ([decisions.md](docs/decisions.md)). No people, clients or certificates there.
- Public copy goes in both `messages/en.json` and `messages/ar.json`, with the
  same keys. Admin UI text is English only and stays in the components.
- Record the source and licence of new media in `public/media/ASSET-LICENSES.md`.
  Files in `public/media/` use Git LFS.

**Frontend**

- On the public site, import `Link` and routing hooks from `@/i18n/navigation`,
  not `next/link`. The admin UI uses `next/link` because it has no locale.
- Import GSAP only from `@/lib/motion/*`, and gate every sequence on
  `prefers-reduced-motion: no-preference`. Take timings and media queries from
  `src/lib/motion/tokens.ts`.
- Entrances above the fold are CSS (`src/styles/motion.css`), so they start
  before JavaScript. Tailwind 4 sets `translate`, `scale` and `rotate`, not
  `transform`: animate the same property.
- Use logical CSS (`ms-`, `me-`, `start-`, `end-`) so Arabic lays out correctly.
- Put colours and text sizes in `src/styles/tokens.css`, not in components.
  Inside a `Section` use the colours that follow its tone: `text-fg`,
  `text-muted`, `text-accent`, `border-line`.
- Server code calls the backend with `adminFetch` or `src/lib/api/repository.ts`.
  Browser code calls `/api/v1/*` on the same origin.
- The public site must still render when the backend is off.

**Backend**

- FastAPI is the only security boundary. Next.js checks are for convenience.
- Every write route needs `require_scope` or `require_role`.
- Every write calls `log_action` in the same transaction. Audit actions are
  limited by a database constraint (`AUDIT_ACTIONS` in `models.py`).
- `audit_logs` and `content_versions` are append-only.
- There is no migration tool. A changed column or constraint does not reach an
  existing PostgreSQL database by itself, so say so when you change a model.
- Keep `SESSION_COOKIE` (`src/lib/admin/constants.ts`) equal to `cookie_name`
  (`backend/app/core/config.py`).

## Definition of done

- The change does what was asked and nothing else.
- `npm run check` passes, with no test weakened.
- New backend behaviour has tests, including a 403 test for new write routes.
- UI changes were looked at in a browser, in `/en` and `/ar` if public.
- The diff was reviewed.
- `docs/progress.md` is updated, and any other doc the change made wrong.
- The final report says what was not done or not checked.
