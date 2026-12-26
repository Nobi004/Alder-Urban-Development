# Requirements

Taken from what the code does and what the existing docs record. This is not a
signed-off specification. Unknowns are marked **TBD**.

**Status:** *Built* means the code exists. *Partial* means part of it is missing
or broken; see [progress.md](progress.md).

## Purpose

- Present Alder Urban Development and its three business areas (food supply
  chain, hospitality, fuel stations) in English and Arabic.
- Let staff edit the site's content without a developer, with a record of who
  changed what.

[site-architecture-plan.md](site-architecture-plan.md) has the business goals,
audiences and the full page plan.

## Public site

| ID | Requirement | Status |
| --- | --- | --- |
| P1 | Pages exist in English (`/en`) and Arabic (`/ar`). Arabic is right-to-left. | Built |
| P2 | `/` always redirects to `/en` | Built |
| P3 | Homepage shows hero, introduction, three sectors, why Alder, news, careers, contact | Built |
| P4 | The homepage still renders when the backend is off | Built |
| P5 | Unknown paths show a 404 in the right language | Built |
| P6 | Motion is disabled for users who prefer reduced motion | Built |
| P7 | Metadata, `hreflang`, sitemap and robots file per locale | Built |
| P8 | Published news appears on the homepage | Built |
| P9 | Navigation, site settings, contact details and legal texts edited in the admin appear on the site | Contact details and legal texts built; the rest not built |
| P10 | Public pages for careers, news articles and legal | Built. The legal texts are drafts until real ones are saved. |
| P11 | Sector, about and investor pages from the site plan | Sector pages, About and Contact built. Investor pages are not planned. |

## Admin panel

| ID | Requirement | Status |
| --- | --- | --- |
| A1 | Staff sign in with email and password | Built |
| A2 | Five roles: `super_admin`, `sub_admin`, `editor`, `reviewer`, `viewer` | Built |
| A3 | Access can be granted per content type and sector | Partial: every type can be granted, but no route uses the sector |
| A4 | Create, edit and delete nav items, content blocks, media, news and careers | Built |
| A5 | Edit site settings, contact details and legal pages | Built |
| A6 | Draft and published states; the site shows only published content | Built |
| A7 | Every change is recorded in an audit log that cannot be edited | Built |
| A8 | Super admins can filter and export the audit log | Built |
| A9 | Content blocks keep versions and can be restored | Built; only super admins can list versions |
| A10 | AI can rewrite text and compare English with Arabic | Partial: tested without calling Groq; no screen to save the API key |
| A11 | Track stock items, movements and low stock | Partial: API only, no UI |

## Rules

- No invented company facts. Missing facts stay out or are marked TBD.
- FastAPI enforces every permission. The UI only hides what a user cannot do.
- All media must be licensed and recorded in `public/media/ASSET-LICENSES.md`.
- The production backend must not start with the development JWT secret.

## Out of scope for now

The README lists these as future work: hotel booking, payments, food quotations
and a fuel station database.

## TBD

| Topic | What is missing |
| --- | --- |
| Company facts | Legal name, registration, address, phone, email. See the [intake checklist](site-architecture-plan.md#8-content-intake-checklist). |
| Brand | Official guidelines, fonts and logo files |
| Arabic copy | Review by a native speaker |
| Next pages | Which pages from the site plan come first |
| Stock | Who uses it, and what the UI must do |
| AI | Whether Groq is the approved provider, and what content may be sent to it |
| Hosting | Backend host, production database, upload storage, domain |
| Targets | Performance, accessibility level, browser support, uptime |
| Data | Privacy rules, retention, backups |
