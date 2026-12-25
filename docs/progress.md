# Progress

Read this first. Update it at the end of every task: keep it short, remove what
is no longer true, and add one line to the log.

**Last updated:** 2026-12-25

## Current state

- The admin panel (phases B1 to B9) is in `feat/admin-panel`, not yet in `main`.
  The pull request is [#2](https://github.com/Nobi004/Alder-Urban-Development/pull/2).
- The public site is one homepage in two languages.
- The homepage has a scroll-driven 3D film after the introduction: one crate of
  oranges goes from the tree to a cold store, the loading dock, the night road, a
  fuel station and a hotel. It replaced the food route and fuel road effects; the
  food and fuel lists are now plain rows.
- The frontend is set up for Vercel. The backend has no host yet
  ([decisions.md](decisions.md)).

## Known bugs

None recorded. The 12 found on 2026-12-25 are fixed (see the log).

## Gaps

- **After the permission fix:** publishing now needs `can_publish`. Editors who
  published with only `can_edit` must be granted it on the Users page. The admin
  UI shows or hides controls by role, not by scope, so such a user still sees the
  status field and gets a 403 on save.
- A fixed dev password was removed from the login page but is still in git
  history. Make sure no real account uses it.
- AI: no screen to save the Groq key, and no test against the real service. AI
  assist needs the `content_blocks` scope even in the news and careers editors.
- Structured content blocks (hero, intro, sectors) are edited as raw JSON.
- The browser tests (`npm run test:motion`) are not in `npm run check` or CI.
- The Arabic film captions need a native check.
- The new animations were tested only in Chrome on this computer: no real phone,
  Safari, Firefox or screen reader.
- The frontend has no unit tests. PostgreSQL has not been tested.
- Admin edits to nav, settings, careers, contact and legal do not appear on the
  public site.
- Uploads will not reach a Vercel frontend ([architecture.md](architecture.md#media)).
- Problems in the `deploy/` templates are listed in [decisions.md](decisions.md).

## Next steps

The owner's current priority is front-end animation. Waves 0 to 3, the 3D film and
the final checks in [animation-plan.md](animation-plan.md) are done, except the
test on real phones and Safari (Z1). The owner approved the full film on
2026-12-25. Next: commit this work (step 1 below).

The steps below are the rest of the backlog, which the owner has not confirmed.

1. **Land this work:** commit, review and merge into `feat/admin-panel`, then
   merge #2 into `main`.
2. **Connect the admin to the public site:** nav, site settings and contact
   details first (P9 in [requirements.md](requirements.md)).
3. **Choose hosting:** backend host, PostgreSQL and upload storage. Add a
   migration tool and test on PostgreSQL before real content goes in.
4. **Public pages:** news list and article, careers, legal.
5. **Editor quality:** proper forms for hero, intro and sector blocks, controls
   that follow scopes, and a screen for the Groq key.
6. **Before launch:** real company facts, Arabic review, browser tests of the
   admin, accessibility and performance checks.

Steps 3 and 6 need decisions or content from the owner.

## TBD

Open product and hosting questions are in [requirements.md](requirements.md#tbd).

## Log

| Date | Change |
| --- | --- |
| 2026-12-25 | Full 3D film on the homepage: harvest, cold store, fuel station and hotel added. The sample page `/journey`, the food route and the fuel road are removed. Fixed a two-second freeze when the film starts. |
| 2026-12-25 | Sample of the 3D supply chain film (loading and night road) at `/en/journey` and `/ar/journey`, with browser tests. Added `three`. The homepage did not change. |
| 2026-12-25 | Animation waves 2 and 3: every homepage section, header, menu, footer and language switch. Removed `framer-motion`. 20 more browser tests. |
| 2026-12-25 | Animation wave 0 and the hero: new hero entrance and exit, cursor light, sector ribbon, smooth scroll on desktop, browser tests, speed script. Section files split. Fixed the empty right column in food and hospitality. |
| 2026-12-25 | Wrote the animation plan. No code changed. |
| 2026-12-25 | Fixed 12 bugs. Security: public drafts, unchecked `can_publish`, password in the login page, Groq key in the URL. Broken: editing and creating in the admin UI, AI assist and key storage, scope grants, invalid `status`, stock and logout auditing. Added permission, AI and stock tests. |
| 2026-12-25 | Agent setup: `AGENTS.md`, architecture, requirements and progress docs, `add-admin-resource` skill, README update. No app code changed. |
| 2026-12-25 | Removed the Render and Oracle VM setups; added `npm run check` |
