# Decisions

## 2026-12-25 — Vercel for the frontend now, VPS later

**Decision**

- The frontend stays on Vercel for now.
- We will buy a VPS later and move to it.
- The Render and Oracle VM setups are removed.

**Last commit that still had the removed files:** `1beb9a9`

| Removed | What it was |
| --- | --- |
| `render.yaml` | Render service and database definition |
| `deploy/deploy.sh` | VM deployment script |
| `docs/deployment-oracle-cloud.md` | Oracle Cloud deployment guide |

To read one again:

```bash
git show 1beb9a9:deploy/deploy.sh
```

**Kept for the VPS:** `deploy/nginx/alder.conf`, `deploy/systemd/alder-api.service`,
`deploy/systemd/alder-web.service`, `deploy/env.production`.

**Known problems in the kept files.** Found by reading them, not by running
them. Fix these when there is a server.

- `alder.conf` refers to TLS certificates that must exist before `nginx -t`
  passes.
- `alder.conf` serves `/favicon.ico` and `/icon.svg` from `public/`, where
  neither file exists (they are in `src/app/`).
- `alder.conf` proxies `/health`, but the backend route is `/api/v1/health`.
- `alder-api.service` runs `/usr/bin/python`. If packages are installed in
  `backend/.venv`, it must run that interpreter.
- `alder-web.service` is only needed if the frontend also moves to the VPS.
- There is no backup script for the database or uploaded media.
- With `deploy.sh` gone, `{{DOMAIN}}` in the templates has to be replaced by
  hand. If a new script is written, create the env file before initialising the
  database, or the backend falls back to SQLite.

**TBD**

- Where the backend runs until the VPS exists.
- VPS provider and operating system.
- Whether the frontend moves to the VPS or stays on Vercel.
