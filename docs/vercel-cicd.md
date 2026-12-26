# CI/CD — Deploying to Vercel

This document is the deployment plan for Alder Urban Development: a
GitHub-Actions quality gate feeding Vercel's native Git integration, with
explicit handling for this repo's Git-LFS media.

## Architecture

```
feature branch ──push──▶ GitHub Actions (quality gate)
        │                     │  typecheck → lint → build → verify, backend tests
        │                     ▼
        ├──PR──▶ Vercel preview deployment  (unique URL per branch/PR)
        │
        └─merge to main──▶ Vercel production deployment
```

Two independent systems:

| | Role | Trigger |
| --- | --- | --- |
| **GitHub Actions** | Quality gate — blocks bad code from being mergeable | every PR, and pushes to `main` |
| **Vercel Git integration** | Builds and hosts the site | preview on every branch push, production on `main` |

A pushed branch without a pull request does not run Actions.

Vercel deploys in parallel with (not gated by) Actions. To make the gate
*enforce* quality, mark the Actions workflow as a **required status check**
on `main` in GitHub branch protection, so PRs cannot merge until it is green.

## One-time Vercel setup

1. **Import the repo**: [vercel.com/new](https://vercel.com/new) →
   `Nobi004/Alder-Urban-Development`. Framework preset **Next.js** is
   auto-detected; no build-command override is needed
   (`npm run build` + automatic output tracing are the defaults).
2. **Enable Git LFS** (critical for this repo — all videos/posters/gallery
   stills are LFS objects): **Settings → Git → Git Large File Storage (LFS) →
   Enabled**, then redeploy. Per the
   [Vercel docs](https://vercel.com/docs/project-configuration/git-settings#git-large-file-storage-lfs),
   Vercel pulls the LFS objects used in the repository once enabled; it is
   free on all plans (bandwidth counts against the Git provider's LFS quota).
   *If this is off, the build silently ships 130-byte pointer files instead
   of videos — the site would "deploy fine" with black sections.*
3. **Production branch**: `main` (the default detection order already picks
   `main`). Preview deployments are produced for every other branch — that is
   how `feat/*` branches get review URLs.
4. **Environment variables** (Settings → Environment Variables, for Production
   and Preview; never commit them). A changed value needs a new deployment.

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SITE_URL` | The public address, for links, sitemap and search engines |
   | `FASTAPI_URL` | The backend's public address. The browser's `/api/v1/*` calls are passed to it. |
   | `FASTAPI_INTERNAL_URL` | The address the Next.js server uses for the backend. On Vercel the same as `FASTAPI_URL`. |
   | `REVALIDATE_SECRET` | The same random value as in the backend. Without it the sign-in limit counts all visitors as one address, and saved content does not refresh the site. |
   | `DEMO_CONTENT` | `false` when the real content is in. Until then sample content shows and search engines are kept out. |

   Without a backend the public site still works; the admin panel does not.

## GitHub Actions quality gate

[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) has two jobs. `quality`
runs `npm ci`, typecheck, lint, build and `npm run verify`. `backend` runs the
Python tests. The browser tests (`npm run test:motion`) are not in it.

Notes:

- **`lfs: true` on checkout** — without it the workflow builds against
  pointer files. (The build itself would still pass — media is referenced by
  URL, not imported — so this is a silent-failure guard, not a build need.)
- `npm run verify` starts `next start` on its own port (3117) and asserts
  `/en`, `/ar`, redirects, lang/dir attributes, copy leakage and 404s; it is
  self-contained and CI-safe.
- Node 22 matches the LTS used locally; pin `node-version` exactly if the
  team wants fully reproducible builds (or add an `.nvmrc`).

## Branch workflow

1. Branch from `main`: `feat/…`, `fix/…`.
2. Push → Vercel publishes a **preview URL**.
3. Open PR → Actions runs the gate; required checks must pass → review → merge.
4. Merge to `main` → Vercel **production** deployment (instant rollback
   available from the deployments tab without rebuilding).

## LFS specifics for this repo

- Tracked patterns live in `.gitattributes`
  (`public/media/**/*.{mp4,webm,jpeg,png}` + `*.jpg`) — enforced locally via
  `git lfs install --local`.
- **Storage budget**: current media ≈ 95 MB of LFS objects, plus older versions; GitHub free-tier
  LFS quota is 1 GB storage / 1 GB per-month bandwidth — comfortable, but
  watch it if footage is re-encoded often (each re-encode adds new objects).
- **Vercel pulls LFS at build time** (step 2 above) — no `git lfs pull` in
  the build command is needed, and none should be added (Vercel's clone
  already handles it when the toggle is on).
- Raw masters (`*-loop.mp4`) stay out of the repo by policy
  (`public/media/README.md`).

## Rollback & safety

- **Preview isolation**: every `feat/*` push gets its own URL; production
  only ever sees merged-to-`main` code.
- **Instant rollback**: Vercel → Deployments → previous production
  deployment → *Promote to Production* (no rebuild, no git operation).
- **Branch protection on `main`**: require PR + green `CI / quality` and `CI / backend` checks;
  this is the single step that turns the workflow from "advisory" into a
  gate.

## Verification checklist (first deploy)

- [ ] LFS toggle ON in Vercel project settings (then redeploy)
- [ ] Preview URL for the current feature branch loads `/en` **and** `/ar`
- [ ] Video sections play on the preview URL (proves LFS objects were
      fetched — a pointer file would show black sections)
- [ ] `public/media/ASSET-LICENSES.md` reachable (docs shipped with site)
- [ ] Actions workflow green on the PR; required check configured on `main`
- [ ] Production deploy after first merge; rollback path known
