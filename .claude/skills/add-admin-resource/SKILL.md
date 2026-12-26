---
name: add-admin-resource
description: Add a new content type to the Alder admin panel end to end - database model, FastAPI routes, permissions, audit log, admin page, editor and tests. Use when asked to add or scaffold an admin section, resource, entity or CRUD module (for example "add a projects section to the admin"). Not for changing fields on an existing type.
---

# Add an admin resource

The steps use `projects` as the example name. Replace it everywhere.

## Before you start

1. Read `AGENTS.md` and `docs/progress.md`.
2. Settle these. Ask the user if the request does not answer them:
   - Fields, and which need English and Arabic versions (`_en`, `_ar`)
   - A list of items, or a single record?
   - Does it need draft and published states?
   - Does the public site show it? If so, on which existing page?
3. Read the closest existing example:

| Need | Backend example |
| --- | --- |
| List of items | `backend/app/api/routes/careers.py` |
| List with a unique slug and publish date | `backend/app/api/routes/news.py` |
| Single record | `backend/app/api/routes/contact.py` |

## Follow these patterns

- **Drafts:** use `can_view_drafts("projects")` on open `GET` routes, as
  `news.py` does. A caller without the `view` scope gets published rows only.
- **Publishing:** call `ensure_can_publish` when a write changes `status` or
  creates a published row.
- **Status:** use the `BlockStatus` type in the schemas.
- **Editing:** link to `/admin/projects?edit=<id>`. The page passes that row to
  the editor as `initialEditing`, with a `key` so it remounts for each row.
- **Create response:** `POST` returns the bare item and `PUT` returns
  `{ item, updated_fields }`. Handle them separately.

## Backend

1. **Model**, `backend/app/db/models.py`
   - Add the table. Use `new_id` and `utcnow` like the others.
   - Add a `CheckConstraint` for `status`, as `News` does.
   - Add `'projects'` to the `entity_type` check on `UserScope`.
2. **Schemas**, `backend/app/api/schemas.py`
   - Add `ProjectCreate`, `ProjectPatch`, `ProjectOut` and
     `ProjectUpdateResponse`. Match `max_length` to the column sizes.
3. **Routes**, `backend/app/api/routes/projects.py`
   - `GET`: `require_scope("projects", "view")`, or `can_view_drafts("projects")`
     if the public site reads it
   - `POST` and `PUT`: `require_scope("projects", "edit")`
   - `DELETE`: `require_scope("projects", "delete")`
   - Call `log_action` before `db.commit()`. Write one row per changed field on
     update. Use only actions listed in `AUDIT_ACTIONS`.
   - If the public site shows the data, call `notify_next_revalidate` in a
     background task, with paths that exist.
4. **Register** the router in `backend/app/main.py`.
5. **Permissions:** add `"projects"` to `_MANAGEABLE_ENTITY_TYPES` in
   `backend/app/api/routes/users.py`. Without it, only super admins get access.

**Existing databases:** there is no migration tool. New tables are created
automatically in development, and by `python -m app.db.bootstrap init` in
production. The changed `user_scopes` check does **not** reach a database that
already exists, so granting the new scope fails there. Tell the user. Do not
delete or alter a database without asking.

## Backend tests

Add `backend/tests/test_projects.py`, using `login` and `audit_entries` from
`tests/conftest.py`. Cover:

- Create, list, update and delete as `super@alder.dev`
- An audit row for each write
- 401 without sign-in, and 403 for `stranger@alder.dev`, on every write route
- 422 for an invalid `status`
- Drafts are hidden from callers without the `view` scope
- 403 when a user with `edit` but not `publish` changes `status`
- A super admin can grant the `projects` scope, and that user can then edit

```bash
cd backend && python -m pytest tests/test_projects.py
```

## Admin UI

Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js
code.

1. **Types**, `src/lib/admin/types.ts`: mirror the API schemas.
2. **Page**, `src/app/admin/(panel)/projects/page.tsx`: a Server Component that
   exports `instant = false`, checks `getCurrentAdmin()`, loads data with
   `adminFetch` and shows an error message if that fails.
3. **Editor**, `src/components/admin/ProjectEditor.tsx`: a Client Component that
   calls `/api/v1/projects`. Use `dir="rtl"` on Arabic fields.
4. **Menu:** add the link to `LINKS` in `src/components/admin/AdminNav.tsx`.
5. **Permissions:** add `"projects"` to `ENTITY_TYPES` in
   `src/components/admin/UserManager.tsx`.

## Public site (only if asked)

- Read the data in `src/lib/api/repository.ts` and return an empty result if the
  backend is off.
- Put labels in both `messages/en.json` and `messages/ar.json`.

## Finish

1. Run `npm run check`. Fix failures; stop after 3 tries. Never weaken a test.
2. With both apps running, create, edit, publish and delete an item in the
   browser. The automated checks do not cover the admin UI.
3. Review the diff.
4. Update `docs/progress.md`, and the tables in `docs/architecture.md` and
   `docs/requirements.md`.
5. Do not commit or push unless asked.
