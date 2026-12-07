# CI/CD — Deploying to Vercel

This document is the deployment plan for Alder Urban Development: a
GitHub-Actions quality gate feeding Vercel's native Git integration, with
explicit handling for this repo's Git-LFS media.

## Architecture

```
feature branch ──push──▶ GitHub Actions (quality gate)
        │                     │  typecheck → lint → build → verify (19/19)
        │                     ▼
        ├──PR──▶ Vercel preview deployment  (unique URL per branch/PR)
        │
        └─merge to main──▶ Vercel production deployment
```

Two independent systems:

| | Role | Trigger |
| --- | --- | --- |
| **GitHub Actions** | Quality gate — blocks bad code from being mergeable | every push + PR |
| **Vercel Git integration** | Builds and hosts the site | preview on every branch push, production on `main` |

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
4. **Environment variables**: none are required today (no server secrets in
   the codebase). If added later (e.g. `NEXT_PUBLIC_SITE_URL` for canonical
   SEO URLs), set them per-environment (Production / Preview) in the same
   settings page — never commit them.

## GitHub Actions quality gate

Add `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          lfs: true          # fetch LFS media so the build sees real files

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - run: npm ci

      - name: Typecheck
        run: npm run typecheck

      - name: Lint
        run: npm run lint

      - name: Build
        run: npm run build

      - name: Route verification (19 assertions)
        run: npm run verify
```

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

1. Branch from `main`: `feat/…`, `fix/…` (this milestone lives on
   `feat/cinematic-sector-demo`).
2. Push → Actions runs the gate; Vercel publishes a **preview URL**
   (commented on the PR by the Vercel bot).
3. Open PR → required check must pass → review → merge.
4. Merge to `main` → Vercel **production** deployment (instant rollback
   available from the deployments tab without rebuilding).

## LFS specifics for this repo

- Tracked patterns live in `.gitattributes`
  (`public/media/**/*.{mp4,webm,jpeg,png}` + `*.jpg`) — enforced locally via
  `git lfs install --local`.
- **Storage budget**: current media ≈ 60 MB of LFS objects; GitHub free-tier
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
- **Branch protection on `main`**: require PR + green `CI / quality` check;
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
