# Progress

Read this first. Update it at the end of every task: keep it short, remove what
is no longer true, and add one line to the log.

**Last updated:** 2026-12-27

## Current state

- The admin panel (phases B1 to B9) and the redesigned public site are in `main`.
- The public site has a homepage, three sector pages (`/sectors/...`), About, News
  (list and articles), Careers (list and roles), Contact, Privacy and Terms, in two
  languages. The redesign brought new colours and type scale, real
  footage, demo content in every gap ([decisions.md](decisions.md)).
- The homepage has a scroll-driven film after the introduction: six real shots,
  from the harvest to a warehouse, the loading dock, the road, a fuel station and
  a hotel. All moving pictures are licensed stock clips, with the Alder colours and
  logo put on the objects in them ([decisions.md](decisions.md)).
- The frontend is set up for Vercel. The backend has no host yet
  ([decisions.md](decisions.md)).

## Known bugs

- Turning a phone can lose the reading position, by a lot on the homepage, because the
  page height changes. Measured in emulated Chrome only.
- Many sign-in attempts at the same moment can pass the limit of 5 (19 of 40 in a test).
- Without JavaScript the "not found" page is blank (its status is still 404), because
  Next.js builds that page in the browser. Every other page can be read without it.

## Before the backend goes online

- Everyone is signed out once by the session change of 2026-12-26.
- Run `python -m app.db.bootstrap init`: production does not start without the new
  `revoked_tokens` table.
- A PostgreSQL database made before 2026-12-26 keeps a rule that deletes a block's
  history with the block. Remove it once: `ALTER TABLE content_versions DROP CONSTRAINT
  fk_content_versions_content_block_id_content_blocks;`
- Set the same `REVALIDATE_SECRET` in both apps ([vercel-cicd.md](vercel-cicd.md)).
- Password hashes that the audit log recorded before 2026-12-26 stay there, because it is
  append-only. The local development database has none.
- The changed nginx template has not been run.

## Gaps

- The fix for clips that never started on iPhone was tested only by imitating the iPhone
  rules in Chrome. Check a real iPhone, also in Low Power Mode
  ([mobile-animation-report.md](mobile-animation-report.md)).
- SVG files uploaded before 2026-12-26 stay in the media folder. New ones are refused.
- A grant limited to one sector gives no access: the routes never ask for a sector.
- Editors who may only edit can still change published text (**owner decision**).
- Stock can go below zero (**owner decision**).
- With demo content off, the pictures on the sector pages hide, but the food pictures on
  the homepage stay (**owner decision**).
- **After the permission fix:** publishing now needs `can_publish`. Editors who
  published with only `can_edit` must be granted it on the Users page. The admin
  UI shows or hides controls by role, not by scope, so such a user still sees the
  status field and gets a 403 on save.
- A fixed dev password was removed from the login page but is still in git
  history. Make sure no real account uses it.
- AI: no screen to save the Groq key, and no test against the real service. AI
  assist needs the `content_blocks` scope even in the news and careers editors.
- Structured content blocks (hero, intro, sectors) are edited as JSON. New blocks start with
  the right fields; sector lists are not among them.
- The browser tests (`npm run test:motion`) are not in `npm run check` or CI.
- The Arabic film captions need a native check.
- The new animations were tested only in Chrome on this computer: no real phone,
  Safari, Firefox or screen reader.
- The frontend has no unit tests. PostgreSQL has not been tested.
- Admin edits to nav and site settings do not appear on the public site.
  `GET /settings/site` needs a login, so the footer cannot read it.
- An unknown article or role shows the "not found" page with `noindex`, but the
  status is 200, not 404: the page has started before the entry is looked up.
- The privacy and terms texts are drafts and say so. They need a lawyer's text, saved
  under Legal in the admin panel.
- About (story, vision, values, shared services, leadership roles) and the texts on
  Careers and Contact are in the messages; the admin panel cannot edit them. Job titles
  have one language in the admin panel, so an Arabic page shows the same title.
- The Contact page has no form and no real map. The drawing says it is only an
  illustration, and it hides when a map link is saved.
- With `DEMO_CONTENT=false` and no contact details saved, the Contact page has only its
  title and one sentence. Save the details before turning demo content off.
- The new Arabic copy needs a native check, on every page.
- The promises, service details, steps and questions on the sector pages are sample
  text in the messages. The admin panel cannot edit them; they hide when
  `DEMO_CONTENT=false`. The one-line statement under each page title always shows.
- The Alder logo in the clips is added to stock footage; no real Alder vehicle or
  site is shown. The tyre shot is only 720p.
- Old stock videos in `public/media/` (`hero*.mp4`, `scene-*`) are no longer used on the site. Keep `scene-hospitality.mp4`: the hotel clip is cut from it.
- Uploads will not reach a Vercel frontend ([architecture.md](architecture.md#media)).
- Problems in the `deploy/` templates are listed in [decisions.md](decisions.md).

## Next steps

The owner approved a redesign plan on 2026-12-25. Done: design system, demo
content, homepage (look approved), sector pages, the About, News, Careers, Contact,
privacy and terms pages, and the Arabic, phone, accessibility and speed pass. The plan
is complete and merged.

The steps below are the rest of the backlog, which the owner has not confirmed.

1. **Land this work:** commit, review and merge into `feat/admin-panel`, then
   merge #2 into `main`.
2. **Connect the admin to the public site:** nav and site settings (P9 in [requirements.md](requirements.md)).
3. **Choose hosting:** backend host, PostgreSQL and upload storage. Add a
   migration tool and test on PostgreSQL before real content goes in.
4. **Editor quality:** proper forms for hero, intro and sector blocks, controls
   that follow scopes, and a screen for the Groq key.
5. **Before launch:** real company facts, Arabic review, browser tests of the
   admin, accessibility and performance checks.

Steps 3 and 5 need decisions or content from the owner.

## TBD

Open product and hosting questions are in [requirements.md](requirements.md#tbd).

## Log

| Date | Change |
| --- | --- |
| 2026-12-27 | Backend tests use the cheapest bcrypt cost, set in `backend/tests/conftest.py`: 235 tests in 18 s on this computer (about 4 minutes in CI before). The app keeps cost 12. |
| 2026-12-27 | Clips after the hero never started on iPhone, because the page waited for a picture before playing. They now play at once, and a tap starts footage that the phone refused. Report in `mobile-animation-report.md`. New `phone-clips.spec.ts`. |
| 2026-12-26 | Fixed what a full check of the project found. Security: safe secrets and settings, sign-in limit, sessions end on sign-out and password change, no SVG or disguised uploads, no staff IDs in public answers, no password hashes in the audit log. Admin: grants, password reset, Deactivate, first contact entry, new blocks, late AI answers, error messages, audit filter. Site: phone menu, header after a click, print styles, first headings, failing clips and their memory, broken addresses, published lists, dates. The hotel clip was cut again so no bar or other venue's sign shows. An independent review followed; its findings are fixed or listed under Known bugs and Gaps. New: 87 backend tests in three files and 23 browser tests in two. |
| 2026-12-26 | Final pass over every page in both languages. Header and small text over bright pictures are darker behind, so they reach contrast 4.5. English pages load 96 KB of fonts instead of 258 KB; sector card clips wait for scrolling. Main content on the simulated phone: 0.9 s on the homepage, 1.7 s on the other pages (was 1.1 and 2.1). New "not found" design. A broken percent code in an address leads to it instead of an error. New `a11y.spec.ts`; `axe-core` is now a direct dev dependency. |
| 2026-12-26 | About, News, Careers, Contact, privacy and terms pages in both languages, with pages for each article and role. Menus, footer, homepage and sitemap lead to them. Published news, roles and legal texts replace the samples. New `published.spec.ts` checks that with a stand-in backend; tests that used menu links to homepage sections now use the hero buttons, because the menu leads to pages. |
| 2026-12-26 | Three sector pages in both languages (opening shot, overview, services, steps, pictures, questions, next sector) and a Sectors menu with pictures. Homepage cards, sections and footer link to them. Own titles, addresses and sitemap entries. New `pages.spec.ts`; tests that used the Hospitality menu link now use News, because the sectors lead to pages. |
| 2026-12-26 | News: pictures arrive as grey newsprint and a gold roller prints their colour, once. Two more browser tests. |
| 2026-12-26 | QA of the food and hotel sections: pausing a clip that still loads now works, the food strip fits a phone held sideways, the hotel headline is readable there, and the fuel section no longer warns without notes. Two more browser tests. |
| 2026-12-26 | Hotel opening: two doors part on scroll, the lights come up and the chandelier clip plays once. Another venue's sign is blurred. Three more browser tests. |
| 2026-12-26 | Food section: the picture strip opens like a window, plays three filmed stages (Picked, Sorted, Shipped) once, with a pause button and progress bars. Each row of "What we handle" has a picture that opens on scroll. Two more browser tests. |
| 2026-12-26 | Alder colours and logo on the truck, fuel station, forklift, cartons, warehouse and hotel display in the clips; other companies' names on them removed. Tools in `scripts/brand-footage/`. |
| 2026-12-26 | Real footage in place of every 3D picture and video: hero, introduction cards, scroll film, fuel section and stills. Removed `three` and the 3D scene. A menu jump past the film no longer downloads a clip. |
| 2026-12-26 | More motion after the owner's review: seven five-second shots from our own 3D world for the introduction cards and the fuel section, cards dealt from a stack, text that lights up while reading. |
| 2026-12-25 | Homepage redesign: colours, type scale, shared parts, truck hero, pictures from the 3D film, shorter film, Why Alder, news, careers, contact and footer with demo content behind `DEMO_CONTENT`. |
| 2026-12-25 | Full 3D film on the homepage: harvest, cold store, fuel station and hotel added. The sample page `/journey`, the food route and the fuel road are removed. Fixed a two-second freeze when the film starts. |
| 2026-12-25 | Sample of the 3D supply chain film (loading and night road) at `/en/journey` and `/ar/journey`, with browser tests. Added `three`. The homepage did not change. |
| 2026-12-25 | Animation waves 2 and 3: every homepage section, header, menu, footer and language switch. Removed `framer-motion`. 20 more browser tests. |
| 2026-12-25 | Animation wave 0 and the hero: new hero entrance and exit, cursor light, sector ribbon, smooth scroll on desktop, browser tests, speed script. Section files split. Fixed the empty right column in food and hospitality. |
| 2026-12-25 | Wrote the animation plan. No code changed. |
| 2026-12-25 | Fixed 12 bugs. Security: public drafts, unchecked `can_publish`, password in the login page, Groq key in the URL. Broken: editing and creating in the admin UI, AI assist and key storage, scope grants, invalid `status`, stock and logout auditing. Added permission, AI and stock tests. |
| 2026-12-25 | Agent setup: `AGENTS.md`, architecture, requirements and progress docs, `add-admin-resource` skill, README update. No app code changed. |
| 2026-12-25 | Removed the Render and Oracle VM setups; added `npm run check` |
