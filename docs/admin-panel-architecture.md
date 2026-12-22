# Admin Panel Architecture — FastAPI + Next.js

> **Status:** approved (decision record below) · **Host:** Hostinger VPS
> **Supersedes:** the Server-Actions-in-Next.js admin sketch discussed earlier;
> `docs/vercel-cicd.md` remains valid only for the public site's quality gate.

---

## 1. Decision record

| Decision | Choice | Why |
| --- | --- | --- |
| Backend language | **Python 3.11 / FastAPI** | Future AI integration (Anthropic/OpenAI SDKs, RAG, pgvector) and stock/ops modules live naturally in Python. Chosen by stakeholder 2026-02. |
| Public site | **Next.js 16 (unchanged)** | SEO-critical SSR/ISR, EN/AR routing, GSAP motion, design tokens — all built. Python does not improve any of it. |
| Admin UI | **Inside the Next.js repo** (`/admin`) | One deploy, shared design system, same-origin cookies, no second frontend build. The admin is a *client* of the FastAPI API. |
| Database | **PostgreSQL 16** on the VPS (SQLite for dev/tests) | One engine for content **and** future pgvector embeddings. |
| Auth | **JWT (HS256) in an httpOnly cookie**, issued by FastAPI | Same-origin via the `/api/v1` proxy — no CORS in the browser, no second auth system. |
| Hosting | **Hostinger VPS** + nginx + PM2 (Next) + systemd/uvicorn (FastAPI) | See §11. |

Rejected alternatives: Django + Django Admin (faster to ship, less control over
the bilingual admin UI), Next.js monolith with Python added later (retrofit
risk once AI/stock arrive), headless CMS (vendor lock-in, no stock/AI module).

## 2. Topology

```
                       ┌──────────────────────────────────────────────┐
 browser ──HTTPS──▶ nginx│  /media/*   → static files (30d cache)      │
                       │  /api/v1/*  → 127.0.0.1:8000  (FastAPI)      │
                       │  /*         → 127.0.0.1:3000  (Next.js)      │
                       └──────────────────────────────────────────────┘
                                  │                      │
                                  ▼                      ▼
                          FastAPI (uvicorn)        Next.js (PM2)
                          /api/v1/auth             public site /[locale]
                          /api/v1/settings         /admin shell + UI
                          /api/v1/audit            /api/revalidate (webhook)
                                  │                      │
                                  └────────┬─────────────┘
                                           ▼
                                    PostgreSQL 16
                                    (alder_cms)
```

**Development:** the browser talks to `http://localhost:3000/api/v1/*` in both
cases — `next.config.ts` rewrites that prefix to `FASTAPI_URL`
(default `http://127.0.0.1:8000`). Production nginx can serve `/api/v1/*`
directly; the rewrite stays as a working fallback, so **one code path in the
browser regardless of environment**. The server-side admin fetches bypass the
proxy and call `FASTAPI_INTERNAL_URL` directly, forwarding the session cookie.

## 3. Repository layout

```
backend/                          # FastAPI — new
├── app/
│   ├── main.py                   # create_app(): routers, CORS, prod guard
│   ├── core/
│   │   ├── config.py             # pydantic-settings (env-driven)
│   │   └── security.py           # bcrypt hash, JWT create/decode
│   ├── db/
│   │   ├── base.py               # DeclarativeBase, id/utcnow helpers
│   │   ├── session.py            # engine + SessionLocal
│   │   ├── models.py             # users, user_scopes, audit_logs, site_settings, nav_items, content_blocks
│   │   └── bootstrap.py          # CLI: init | create-user | install-trigger
│   ├── services/
│   │   ├── audit.py              # log_action() — the single audit entry point
│   │   └── revalidate.py         # best-effort webhook → Next /api/revalidate
│   ├── api/
│   │   ├── deps.py               # get_db, get_current_user, require_role, require_scope
│   │   ├── schemas.py            # pydantic request/response models
│   │   └── routes/               # auth.py, settings.py, audit.py
│   └── …
├── tests/                        # pytest: auth, RBAC, settings, audit immutability
├── requirements.txt
└── pytest.ini

src/app/admin/                    # Next.js admin UI — new (second root layout)
├── login/layout.tsx              # root layout: html/body, centered card
├── login/page.tsx                # client sign-in form
└── (panel)/                      # root layout: html/body + session check + shell
    ├── layout.tsx                # renders SessionExpired screen when no valid session
    ├── page.tsx                  # dashboard (welcome + recent audit)
    ├── settings/page.tsx         # site settings editor (EN + AR)
    └── audit/page.tsx            # audit log viewer (filters, super_admin)

src/lib/
├── fonts.ts                      # font loaders shared by BOTH root layouts
└── admin/
    ├── api.ts                    # adminFetch(): server-side client, forwards cookie
    ├── session.ts                # getCurrentAdmin(): cookie? /auth/me : null
    ├── types.ts                  # TS mirrors of the API schemas
    └── constants.ts              # cookie name (parity with backend settings)

src/components/admin/             # AdminNav, LogoutButton, SettingsForm, SessionExpired
src/app/api/revalidate/route.ts   # POST webhook: secret-checked revalidatePath
src/proxy.ts                      # locale middleware + optimistic /admin session guard

backend/scripts/smoke_e2e.py      # end-to-end smoke: login→edit→audit→revalidate
```

Admin UI strings are **English-only literals in the components** (staff tool,
not public site copy) — the `messages/*.json` rule remains for everything
under `/[locale]`.

## 4. Data model (core — created by `python -m app.db.bootstrap init`)

| Table | Purpose | Notes |
| --- | --- | --- |
| `users` | Admin accounts | `role ∈ super_admin, sub_admin, editor, reviewer, viewer`; `is_active` flag (no hard deletes — audit must survive) |
| `user_scopes` | Per-entity grants for non-super admins | `(user_id, entity_type, sector)` unique; `sector=''` means *all sectors* (NOT NULL so the unique index works on SQLite and PG alike) |
| `audit_logs` | **Append-only** who-did-what trail | One row per changed *field*; `actor_email` denormalized; `actor_id` nullable for failed logins |
| `site_settings` | Singleton branding/metadata row | logos, favicon, footer copyright (EN/AR), social links, GA4 id |
| `nav_items` | Primary navigation | EN/AR labels, sort order, visibility, external flag, parent for future mega-menu |
| `content_blocks` | Polymorphic section content | `(block_type, entity_id, locale)` unique; `entity_id=''` for singleton blocks; `status ∈ draft, published` |

Phase-2 tables (news, careers, contact departments, legal pages, media assets,
content versions) are specified with full DDL in
`docs/site-architecture-plan.md` §content-model and land with their feature
phases; nothing in this architecture changes to add them.

### Audit immutability (defense in depth)

1. **Application layer** — SQLAlchemy `before_update` / `before_delete`
   listeners on `AuditLog` raise on any mutation. Enforced on every backend
   (SQLite and PostgreSQL), covered by tests.
2. **Database layer** — `bootstrap install-trigger` installs PG triggers that
   `RAISE EXCEPTION` on UPDATE/DELETE (protects against direct `psql` access).

### Audit row shape

```
actor_id · actor_email · entity_type · entity_id · action · field_path
old_value(JSONB) · new_value(JSONB) · ip_address · user_agent · occurred_at
```

`action ∈ create, update, delete, publish, unpublish, restore, upload, replace,
login, logout`. Settings edits write **one row per changed field** with exact
old/new values — that is the "who did what" granularity asked for.

## 5. RBAC

```
super_admin   every scope, bypasses user_scopes entirely; manages users + sees the full log
sub_admin     scoped: only entities/sectors granted in user_scopes
editor        scoped like sub_admin; typical grant = {entity: edit}
reviewer      scoped: can_view only (read-only UI + API)
viewer        can_view only, no grants → 403 everywhere except /auth/me
```

Enforcement is **server-side only** (`require_scope(entity, action)` in
`backend/app/api/deps.py`); the UI hides what you cannot do, but hiding is
never the control. Every route declares its dependency explicitly:

```python
@router.put("/site")
def update_site(..., user=Depends(require_scope("site_settings", "edit"))): ...
```

## 6. Auth flow

1. `POST /api/v1/auth/login` `{email, password}` → bcrypt verify → HS256 JWT
   `{sub, role, exp}` → `Set-Cookie: alder_session=…; HttpOnly; SameSite=Lax`
   (+ `Secure` when `COOKIE_SECURE=true`). Failed attempts are audited with
   `actor_id=NULL` and the attempted email.
2. Every subsequent request carries the cookie. `get_current_user` accepts
   **either** the cookie or `Authorization: Bearer` (for scripts/tests).
3. `GET /api/v1/auth/me` → current user (401 when absent/expired/inactive).
4. `POST /api/v1/auth/logout` → audit + cookie clear (tolerates an already
   invalid token — it must always succeed in clearing the browser state).
5. Next.js side — two layers, because a redirect *inside* the PPR shell
   cannot change the status code:
   - `src/proxy.ts` does the **optimistic** check: any `/admin/*` path other
     than `/admin/login` without the cookie gets a real `307` to the login
     page before rendering. It also keeps `/admin` out of locale handling
     (the panel is English-only, never rewritten to `/en/admin`).
   - `(panel)/layout.tsx` re-validates via `/auth/me` per request. No cookie
     → immediate `null` (no backend call, so shell prerendering never bakes a
     failed fetch). Cookie present but invalid/expired → renders the
     `SessionExpired` screen, which navigates client-side to the login page.
   **FastAPI is the only real gate** — both Next-side checks are UX, not
   security.

Token lifetime: 8 h default (`ACCESS_TOKEN_EXPIRE_MINUTES`). No refresh token
in MVP; a longer-lived staff session can be added without changing the cookie
contract.

## 7. API surface (v1)

| Method | Path | Guard | Notes |
| --- | --- | --- | --- |
| GET | `/api/v1/health` | — | liveness |
| POST | `/api/v1/auth/login` | — | sets cookie, audits |
| POST | `/api/v1/auth/logout` | cookie optional | audits, clears cookie |
| GET | `/api/v1/auth/me` | session | current user + role |
| GET | `/api/v1/settings/site` | session | synthesizes defaults if row missing |
| PUT | `/api/v1/settings/site` | `scope(site_settings, edit)` | diffs → per-field audit rows → revalidate webhook |
| GET | `/api/v1/audit` | `role(super_admin)` | filters: `action, entity_type, actor, from, to`; `limit≤200`, `offset` |
| GET | `/api/v1/nav` | `scope(nav, view)` | list nav items sorted for rendering |
| POST | `/api/v1/nav` | `scope(nav, edit)` | create → audit → revalidate |
| PUT | `/api/v1/nav/:id` | `scope(nav, edit)` | per-field diff → audit → revalidate |
| DELETE | `/api/v1/nav/:id` | `scope(nav, delete)` | audit snapshot → delete (children promoted) → revalidate |
| GET | `/api/v1/content` | `scope(content_blocks, view)` | list blocks; filter by type/locale/status/entity |
| POST | `/api/v1/content` | `scope(content_blocks, edit)` | create → audit → revalidate if published |
| PUT | `/api/v1/content/:id` | `scope(content_blocks, edit)` | column + sub-key content diff → audit → revalidate |
| DELETE | `/api/v1/content/:id` | `scope(content_blocks, delete)` | audit snapshot → delete → revalidate |
| POST | `/api/v1/uploads` | `scope(media, edit)` | file → public/media; audited as `upload` |
| GET | `/api/v1/media` | `scope(media, view)` | list assets; filter by filename / content type |
| PUT | `/api/v1/media/:id` | `scope(media, edit)` | update alt text (EN/AR) → audit → revalidate |
| PUT | `/api/v1/media/:id/replace` | `scope(media, edit)` | swap file (old kept until commit succeeds) → audit → revalidate |
| DELETE | `/api/v1/media/:id` | `scope(media, delete)` | audit snapshot → delete file + row → revalidate |
| GET | `/api/v1/users` | `role(super_admin)` | list all admin users |
| POST | `/api/v1/users` | `role(super_admin)` | create user → audit |
| GET | `/api/v1/users/:id` | `role(super_admin)` | get user with scopes |
| PUT | `/api/v1/users/:id` | `role(super_admin)` | update user (name, role, is_active) → per-field audit |
| DELETE | `/api/v1/users/:id` | `role(super_admin)` | deactivate user (audited, can't deactivate self or last super_admin) |
| GET | `/api/v1/users/:id/scopes` | `role(super_admin)` | list user's scopes |
| PUT | `/api/v1/users/:id/scopes` | `role(super_admin)` | replace all scopes → audit |
| POST | `/api/v1/users/:id/scopes` | `role(super_admin)` | grant one scope → audit |
| DELETE | `/api/v1/users/:id/scopes/:id` | `role(super_admin)` | revoke one scope → audit |

Interactive docs at `/api/v1/docs` (`DOCS_ENABLED=false` in production).

## 8. Admin UI map

| Route | Render | Guard | Purpose |
| --- | --- | --- | --- |
| `/admin/login` | static shell + client form | none | sign in |
| `/admin` | dynamic (`instant = false`) | session | dashboard: role, quick links, last 8 audit rows |
| `/admin/settings` | dynamic | session + API scope | EN/AR site settings form; changed fields reported |
| `/admin/nav` | dynamic | session + API scope | nav item manager: EN/AR labels, sort, visibility, parent |
| `/admin/content` | dynamic | session + API scope | content block manager: type × locale × entity, rich text + image |
| `/admin/media` | dynamic | session + API scope | media library: list assets, per-locale alt text, replace, delete |
| `/admin/users` | dynamic | session + role(super_admin) | user manager: create/edit/deactivate users, grant/revoke scopes |
| `/admin/audit` | dynamic | session + API role | filterable, paginated audit table |

Both root layouts import `src/app/globals.css` and the shared font variables
(`src/lib/fonts.ts`). All panel pages export `export const instant = false` —
they read cookies/request data, so with `cacheComponents` they must opt out of
the static shell (Next 16 convention, see `node_modules/next/dist/docs/app/guides/instant-navigation.md`).

## 9. Revalidation contract

When content changes, FastAPI POSTs (best-effort, after commit, via FastAPI
`BackgroundTasks`):

```jsonc
POST http://127.0.0.1:3000/api/revalidate
{ "secret": "<REVALIDATE_SECRET>", "paths": ["/en", "/ar", "/en/news/x"] }
```

`src/app/api/revalidate/route.ts` compares the secret with a timing-safe
equal and calls `revalidatePath` for each path. Unset secret → `503`
(disabled). This contract becomes load-bearing in phase M4, when public pages
start reading from the API; today's static pages don't need it yet, but the
loop is built and testable now.

## 10. Environment variables

**Next.js (root `.env.example`)**

| Var | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | SEO origin (existing) |
| `FASTAPI_URL` | `http://127.0.0.1:8000` | rewrite target for `/api/v1/*` |
| `FASTAPI_INTERNAL_URL` | `http://127.0.0.1:8000` | server-side fetches from admin layouts |
| `REVALIDATE_SECRET` | *(empty = disabled)* | webhook shared secret |

**FastAPI (`backend/.env.example`)**

| Var | Default | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | `development` | `production` enables the JWT-secret guard |
| `DATABASE_URL` | `sqlite:///./alder_dev.db` | prod: `postgresql+psycopg://…`; Render: `sqlite:///./alder_dev.db` |
| `JWT_SECRET` | dev placeholder | **must** be set in production |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `480` | session length |
| `COOKIE_SECURE` | `false` | `true` behind HTTPS |
| `NEXT_REVALIDATE_URL` | `http://127.0.0.1:3000/api/revalidate` | empty disables webhook |
| `REVALIDATE_SECRET` | *(empty)* | must match Next side |
| `CORS_ORIGINS` | `http://localhost:3000` | set to your Vercel domain in production |
| `DOCS_ENABLED` | `true` | off in production |

## 11. Local development

```bash
# terminal 1 — API (from repo root)
cd backend
python -m venv .venv && .venv\Scripts\activate    # optional; system python works
pip install -r requirements.txt
python -m app.db.bootstrap init                   # create tables
python -m app.db.bootstrap create-user --email you@alder.dev --name "You" --role super_admin
uvicorn app.main:app --reload --port 8000

# terminal 2 — site + admin
npm install
npm run dev                                        # http://localhost:3000/admin
```

## 12. Deployment — Render (backend) + Vercel (frontend)

Backend and frontend deploy separately. The frontend proxies `/api/v1/*` to
the Render backend; the backend calls the Next.js `/api/revalidate` webhook
to purge cached pages after content changes.

### Backend on Render

1. Create a new **Web Service** on Render, connect this repo.
2. Runtime: **Python 3**, Build command:
   `pip install -r backend/requirements.txt`
   Start command: `cd backend && python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Add a **PostgreSQL** database (or use SQLite with ephemeral disk — data
   resets on redeploy).
4. Set environment variables (match `backend/.env.example`):
   - `ENVIRONMENT=production`
   - `DATABASE_URL` (from Render DB, or `sqlite:///./alder_dev.db`)
   - `JWT_SECRET` (generate: `openssl rand -base64 48`)
   - `COOKIE_SECURE=true`
   - `NEXT_REVALIDATE_URL=https://your-frontend.vercel.app/api/revalidate`
   - `REVALIDATE_SECRET` (match Next.js side)
   - `CORS_ORIGINS=https://your-frontend.vercel.app`
   - `DOCS_ENABLED=false`

### Frontend on Vercel

1. Connect this repo to Vercel. Framework preset: Next.js.
2. Build command: `npm run build` (auto-detected).
3. Set environment variables (match `root .env.example`):
   - `NEXT_PUBLIC_SITE_URL=https://your-frontend.vercel.app`
   - `FASTAPI_URL=https://your-backend.onrender.com`
   - `FASTAPI_INTERNAL_URL=https://your-backend.onrender.com`
   - `REVALIDATE_SECRET` (match backend side)
   - `ADMIN_DEV_MODE=false`

4. The `/api/v1/*` rewrite in `next.config.ts` forwards browser requests to
   the Render backend. The `alder_session` cookie is set same-origin on the
   Vercel domain, so auth works across domains.

### Fallback behaviour

- **Public site**: When FastAPI is unreachable, pages render demo content
  from `messages/*.json` translations instead of crashing.
- **Admin panel**: When FastAPI is unreachable, shows a "Backend not
  configured" message with required env vars listed.

### Files

- `render.yaml` — Render service definition (optional one-click deploy)
- `vercel.json` — Vercel build configuration
- `backend/.env.example` — backend env template
- `.env.example` — frontend env template
- `deploy/` — Oracle Cloud deployment files (kept for reference, not used
  for Render/Vercel)

CI (`.github/workflows/ci.yml`) runs the quality gate **and** `backend/ pytest`
on every push; deploy to Render/Vercel is via their respective Git
integrations or CLI.


on every push; deploy is a separate SSH/rsync step on `main` (still to be
wired — see phases).

## 13. Phases

| Phase | Scope | Done when |
| --- | --- | --- |
| **B1 — delivered** | FastAPI core: auth, RBAC, audit, site settings; admin login + dashboard + settings + audit UI; revalidate webhook; tests + CI | ✅ `pytest` 24/24 → 89/89 with B6 → 95/95 with B7, quality gate green, `scripts/smoke_e2e.py` 16/16 end-to-end |
| **B2 — delivered** | Nav items + content blocks CRUD; free-form block types; rich-text bodies (TipTap); image uploads to `public/media`; per-field + sub-key audit; RBAC scopes `nav`/`content_blocks`/`media`; admin UI at `/admin/nav` and `/admin/content` | `pytest` 50/50, quality gate green |
| **B3 — delivered** | Media library: media model + CRUD routes, per-locale alt text (EN/AR), file replace (atomic), delete with disk cleanup, admin UI at `/admin/media`; image optimization + S3/object storage deferred | `pytest` 59/59, quality gate green |
| **B4 — delivered** | Users & scopes UI: user CRUD (create/edit/deactivate), per-entity per-sector scope grants, super_admin-only, self-deactivation and last-super_admin protection, admin UI at `/admin/users` | `pytest` 74/74, quality gate green |
| **B5 — delivered** | Public site reads from API: repository layer fetches content blocks + nav from FastAPI; homepage (`/[locale]`) renders API content; draft/published status respected; revalidation webhook busts both locales on publish | `pytest` 89/89, quality gate green, build green, verify 19/19 |
| **B6 — delivered** | News / careers / contact / legal modules: news CRUD with slug + publish lifecycle, careers CRUD, contact singleton, legal pages (privacy/terms) with page_type; RBAC scopes `news`/`careers`/`contact`/`legal`; admin UI at `/admin/news`, `/admin/careers`, `/admin/contact`, `/admin/legal` | `pytest` 89/89, quality gate green |
| **B7 — delivered** | Content versions + rollback UI; audit export | any version restorable |
| **B8 — delivered** | Deployment pipeline: FastAPI on Render + Next.js on Vercel; render.yaml + vercel.json; fallback demo content when backend unreachable; admin maintenance screen when backend missing | production site live behind HTTPS |
| B9 | AI module (Python): content assist + EN/AR QA; stock module (`alder_ops` DB) | stakeholder demo |

## 14. Quality gates

```bash
# backend — unit/integration tests
cd backend && python -m pytest -q   # auth, RBAC, settings, audit immutability

# end-to-end smoke (both servers running, see §11)
cd backend && python scripts/smoke_e2e.py \
    --email admin@alder.dev --password "YourPass123!"
# exercises: /api/v1 rewrite, cookie auth, /admin guards, settings PUT,
#            audit rows (old->new + actor), revalidate webhook, logout

# frontend (unchanged gate — must stay green with the admin added)
npm run typecheck && npm run lint && npm run build && npm run verify
```

CI runs the backend tests and the full frontend gate as separate jobs.
`npm run verify` still asserts the 19 public route/locale invariants —
`/admin` is deliberately outside them (staff UI, not public site).
