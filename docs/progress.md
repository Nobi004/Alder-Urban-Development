# Progress

Read this first. Update it at the end of every task: keep it short, remove what
is no longer true, and add one line to the log.

**Last updated:** 2026-12-26

## Current state

- The admin panel (phases B1 to B9) is in `feat/admin-panel`, not yet in `main`.
  The pull request is [#2](https://github.com/Nobi004/Alder-Urban-Development/pull/2).
- The public site is a homepage and three sector pages (`/sectors/...`) in two
  languages. The header has a Sectors menu. It was redesigned on the
  branch `feat/site-redesign` (pushed, no pull request): new colours and type scale, real
  footage, demo content in every gap ([decisions.md](decisions.md)).
- The homepage has a scroll-driven film after the introduction: six real shots,
  from the harvest to a warehouse, the loading dock, the road, a fuel station and
  a hotel. All moving pictures are licensed stock clips, with the Alder colours and
  logo put on the objects in them ([decisions.md](decisions.md)).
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
- Admin edits to nav, site settings and legal do not appear on the public site.
  `GET /settings/site` needs a login, so the footer cannot read it.
- News and careers on the homepage have no pages of their own yet. With
  `DEMO_CONTENT=false` and nothing published, the News and Careers menu links lead
  nowhere until those pages exist.
- The new Arabic copy needs a native check, the sector pages included.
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
content, homepage (look approved), Sectors menu and three sector pages. Then:

1. About, News, Careers, Contact, privacy and terms pages.
2. Arabic, phone, accessibility and speed pass.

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
