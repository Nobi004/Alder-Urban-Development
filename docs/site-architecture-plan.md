# Alder Urban Development — Website Architecture & Content Plan

> **Status:** approved for build · **Date:** 15 December 2026 · **Companion:**
> [`competitor-audit-pran-foods.md`](./competitor-audit-pran-foods.md)
>
> **Purpose.** Define the complete information architecture, the content of every
> page, the facts required to fill it, and the build phases that turn the current
> single-page build into a full corporate site — in English and Arabic.

---

## 1. Site objectives

Your five stated goals, ranked by weight. Ranking matters: when goals collide
(the hero must choose one message; the nav has six slots, not twelve) the higher
number wins.

| # | Goal | Weight | Primary KPI | Serves |
| :---: | --- | :---: | --- | --- |
| **G1** | **Corporate credibility** | **35%** | Qualified inbound enquiries citing the site | Partners, suppliers, banks, government, Vision 2030 reviewers |
| **G2** | **B2B commercial leads** | **25%** | Form submissions routed to the right department | HORECA buyers, retail category managers, franchise/dealer candidates |
| **G3** | **Customer-facing** | **15%** | Property/station lookups, dining and stay enquiries | Travellers, diners, motorists |
| **G4** | **Recruitment** | **15%** | Careers page → application start rate | Candidates across three sectors |
| **G5** | **Investor / stakeholder** | **10%** | Profile-pack downloads, IR enquiries | Board, shareholders, lenders, analysts |

**Consequence for design:** G1 dominates the homepage and the About tree. G2
dominates every sector sub-page (each ends in a department-specific CTA). G3 is
served by locator and property pages, not by the homepage. G4 and G5 get their
own top-level sections rather than being buried in the footer — this is exactly
where PRAN is weakest (audit §4.3).

---

## 2. Audience personas

Each persona has one **10-second question** the page they land on must answer
immediately.

| # | Persona | Lands on | 10-second question | Proof required |
| :---: | --- | --- | --- | --- |
| **P1** | **Government / Vision 2030 reviewer** | `/` → `/about` | "Is this a real, substantial Saudi enterprise?" | Legal entity, CR, sectors, footprint, governance, Saudization/employment stance |
| **P2** | **B2B buyer** (hotel F&B director, retail category manager, QSR operator) | `/sectors/food-supply-chain/…` | "Can they supply *my* category, at *my* volume, on *my* schedule?" | Categories, cold-chain integrity, coverage, lead times, certifications |
| **P3** | **Supplier / partner** | `/sectors/food-supply-chain/bulk-trading` → `/contact` | "How do I become a supplier or distributor, and what are the criteria?" | Qualification process, document list, response SLA |
| **P4** | **Candidate** | `/careers` | "Are there roles in *my* sector, and how do I apply?" | Open roles by sector, culture, benefits, application flow |
| **P5** | **Traveller / diner / motorist** | `/sectors/hospitality/…`, `/sectors/fuel-stations/station-locator` | "Where is it, what does it cost me in time, and can I get there?" | Properties, room types, dining, station map, services |
| **P6** | **Investor / lender** | `/investor-relations` | "What does this group own, and how is it governed?" | Group structure, ownership, reporting, contacts |

**Rule:** a page may serve several personas, but its hero must answer **one**
of the six questions above. The rest are answered by subsequent sections.

---

## 3. Positioning

### 3.1 The line

> **Alder Urban Development — three sectors, one standard of delivery.**

### 3.2 Positioning statement (internal)

> Alder Urban Development is a Saudi diversified group operating **food supply
> chain, hospitality and fuel stations**. We sell *delivery* — temperature
> integrity from port to plate, guest experience from arrival to departure, and
> fuel availability from forecourt to fleet. Where our competitors sell brands
> and taste, we sell coverage, reliability and lead time.

### 3.3 Voice rules

| Do | Don't |
| --- | --- |
| State coverage, capacity, lead time, temperature range | Adjectives without a number behind them |
| Name the certification *and* the certifying body *and* the date | "Quality assured" with nothing attached |
| Use short, declarative, infrastructural sentences | FMCG superlatives ("the taste of life", "yum") |
| One number per claim, with an owner and a source | Two different numbers for the same fact (audit §5.3) |
| Write Arabic as Arabic — not as translated English | Literal translation that reads like a gloss |
| Say "we don't publish this yet" where true | Publish placeholders or demo copy |

### 3.4 Deliberate divergences from PRAN

| PRAN does | Alder does | Why |
| --- | --- | --- |
| 150-item flat brand list | 3 sector hubs → 6+4+5 filtered sub-pages | Depth with structure, not clutter |
| One mega contact form | Department-routed contact | G2 requires routing, not a shared inbox |
| English-only | `/en` + `/ar`, RTL-first | KSA audience; PRAN's biggest gap (audit §7.2) |
| 200-vs-400 contradictory numbers | Few, sourced, owned numbers | Accuracy is the trust strategy |
| CSR-heavy news feed | Categorised news incl. sector and investment news | P2 and P6 need substance |

---

## 4. Route map

### 4.1 Static routes — 32 templates × 2 locales = **64 prerendered pages**

```
/en  /ar                                                          HOME

/about                                                            Group
 /about/leadership                                                Leadership
 /about/group-structure                                           Sectors & sister companies
 /about/values-and-governance                                     Values · governance · policies

/sectors                                                          Sector index
 /sectors/food-supply-chain                                       ← HUB
   /import-distribution    /cold-chain-logistics   /horeca-supply
   /bulk-trading           /own-brands             /quality-and-certifications
 /sectors/hospitality                                             ← HUB
   /properties            /serviced-apartments    /dining
   /development-pipeline
 /sectors/fuel-stations                                           ← HUB
   /network               /station-locator        /convenience-retail
   /ev-and-fleet          /dealership

/investor-relations                                               ← new (PRAN has none)
/news                                                             Article index
/careers                                                          Roles index
/sustainability                                                   ESG · Vision 2030 · SDGs
/contact                                                          Contact + routing

/legal/privacy   /legal/terms   /legal/cr                         Legal
```

### 4.2 Dynamic routes

| Route | Generator | Output |
| --- | --- | --- |
| `/[locale]/news/[slug]` | `generateStaticParams` from typed content | One page per article |
| `/[locale]/careers/[slug]` | `generateStaticParams` from typed content | One page per role |
| `/[locale]/[...rest]` | catch-all → `notFound()` | **Localized 404** — currently missing (README limitation 5) |

### 4.3 Why this shape

- **Three levels maximum.** `/sectors/{sector}/{capability}` — a visitor is
  never more than three clicks from home, and breadcrumbs are trivially correct.
- **Sector hubs absorb the current homepage sections.** `food-supply-chain`,
  `hospitality`, `fuel-stations` already exist as `SectionId`s in
  `src/lib/config/site.ts`; they graduate from `#anchors` to real routes.
- **Sub-pages map 1:1 to buyer intent.** Five food sub-pages = five distinct
  buyers (audit §6.1). One page could never serve all five.

---

## 5. Navigation specification

### 5.1 Primary nav (desktop, ≥ 768 px)

| Slot | Target | Notes |
| --- | --- | --- |
| About | `/about` | |
| Sectors ▾ | panel | Food Supply Chain · Hospitality · Fuel Stations — each row expands its sub-links |
| Investors | `/investor-relations` | Promotes G5 out of the footer |
| News | `/news` | |
| Careers | `/careers` | Promotes G4 |
| Contact | `/contact` | |
| EN/ع | locale switcher | Existing `LocaleSwitcher` — preserves pathname |

Six slots. The Sectors panel is the only flyout — everything else is a flat link.

**Rewires `primaryNav` in `src/lib/config/site.ts`** from
`{ section, hash, labelKey }` to `{ href, labelKey, children? }`. `sectorNav`
derives from it exactly as today, so `CorporateIntro`'s hairline index keeps
working unchanged.

### 5.2 Breadcrumbs

Rendered on every route below the header, from `/sectors` down.

```
Home › Sectors › Food Supply Chain › Cold Chain & Logistics
```

Required for `BreadcrumbList` JSON-LD (§10.3).

### 5.3 Footer — four columns

| Sectors | Company | Resources | Legal |
| --- | --- | --- | --- |
| Food Supply Chain (→ 6 sub-links) | About | News | Privacy |
| Hospitality (→ 4 sub-links) | Leadership | Careers | Terms |
| Fuel Stations (→ 5 sub-links) | Group Structure | Sustainability | CR |
| | Values & Governance | Investor Relations | |
| | | Contact | |

Plus: logo, one-line descriptor, address block, phone, e-mail, locale switch,
`© {year} Alder Urban Development`.

### 5.4 Mobile (< 768 px)

Existing full-screen overlay (`MobileNav`) — already implements focus trap,
`Escape`, scroll lock, `aria-expanded`. Only the tree changes to match §5.1.

### 5.5 Header variants

- **Dark-hero pages** (`/`, sector hubs): transparent → solid on scroll
  (existing 24 px threshold behaviour).
- **All other pages:** `variant="solid"` from the start (already supported).

---

## 6. Page-by-page content specification

**Legend:** `S` = required section · `M` = media slot · `CTA` = call to action ·
`SCHEMA` = JSON-LD type.

Every page additionally carries: breadcrumb, locale-correct `generateMetadata`
(via `createMetadata`), `alternates.languages` hreflang (already automatic), and
a single `<h1>`.

---

### 6.1 `/` — Home · SCHEMA `WebSite` + `Organization`

| # | Block | Content |
| :---: | --- | --- |
| 1 | **Hero** (M) | Existing cinematic hero. Headline unchanged: *Food. Hospitality. Fuel.* / *One group. Three business areas.* Subtitle gains a Saudi descriptor. |
| 2 | **Intro** | Existing `CorporateIntro` — statement + prose + hairline sector index. |
| 3 | **Sector scenes ×3** | Existing `SectorScene`s. **Demo copy and `DemoLabel` chip removed** — replaced by verified capability statements (§7). |
| 4 | **Proof band** (S) | 4 counters, each with source + as-of date. e.g. `3 sectors` · `N stations` · `N m² cold storage` · `N properties`. *Values from intake checklist §8.* |
| 5 | **Highlights band** | Existing `HighlightsBand`. |
| 6 | **News band** | Existing `NewsBand` → shows 3 most recent real articles. |
| 7 | **Contact closing** | Existing `ContactClosing` → CTA routes to `/contact`. |
| | **CTA** | Primary: *Talk to a sector team* → `/contact` |
| | **SCHEMA** | `Organization` (logo, `areaServed: SA`, `numberOfEmployees`, `subOrganization` ×3, `contactPoint` per sector) |

---

### 6.2 `/about` · SCHEMA `AboutPage`

| # | Block | Content |
| :---: | --- | --- |
| 1 | Hero | *Who we are* — 2-line headline + lead |
| 2 | **Narrative** | 3 paragraphs: origin, what the group does today, where it is going |
| 3 | **At a glance** (S) | Fact table: legal name · founded · HQ · sectors · geographic coverage · workforce — each cell sourced |
| 4 | **Timeline** (S) | Vertical editorial timeline (reuses `LineReveal` + rule-draw pattern from `IntroScene`) |
| 5 | **Sector index** | Three cards → `/sectors/*` |
| 6 | **Leadership teaser** | 3 portraits → `/about/leadership` |
| 7 | **Governance teaser** | → `/about/values-and-governance` |
| | **CTA** | *Download company profile* (PDF) · *Contact the group* |
| | **M** | One wide architectural/operational still |

**Requires:** founding year, milestones (min 5), workforce figure, coverage claim.

---

### 6.3 `/about/leadership` · SCHEMA `ItemList` of `Person`

| # | Block | Content |
| :---: | --- | --- |
| 1 | Hero | *Leadership* |
| 2 | **Board** (S) | Portrait + name + title + 2-line bio per member |
| 3 | **Executive team** (S) | Same structure |
| 4 | **Governance note** | How the board and sector teams relate |
| | **CTA** | *Investor relations* → `/investor-relations` |

**Requires:** names, titles, approved portraits, approved bios — **nothing
published without written sign-off.**

---

### 6.4 `/about/group-structure` · SCHEMA `ItemList`

| # | Block | Content |
| :---: | --- | --- |
| 1 | Hero | *One group, three sectors* |
| 2 | **Structure diagram** (M) | Group → 3 sectors → operating entities. Built in markup/SVG, not a flat image, so it is translatable and accessible. |
| 3 | **Entity table** (S) | Legal name · sector · activity · status |
| 4 | **Relationships** | Brand partners, managed properties, dealer network |
| | **CTA** | *Partnership enquiries* → `/contact` |

**Requires:** registered legal names, ownership relationships, any JV/brand agreements.

---

### 6.5 `/about/values-and-governance` · SCHEMA `AboutPage`

| # | Block | Content |
| :---: | --- | --- |
| 1 | Hero | *How we work* |
| 2 | **Values** (S) | **Enumerated, named values** (4–6), each with one sentence of behaviour — the explicit fix for PRAN's unenumerated values (audit §5.2) |
| 3 | **Code of conduct** summary | + link to full document |
| 4 | **Policies** (S) | Health & safety · quality · anti-bribery · data protection · environmental — each downloadable |
| 5 | **Compliance** | Regulatory registrations, CR, sector licences |
| | **CTA** | *Supplier code of conduct* (PDF) |

---

### 6.6 `/sectors` — sector index · SCHEMA `ItemList`

| # | Block | Content |
| :---: | --- | --- |
| 1 | Hero | *Three sectors, one standard* |
| 2 | **Three large cards** | Each: still image, one-line capability statement, 3 proof points, link to hub |
| 3 | **Cross-sector statement** | Why the three belong together (shared logistics, shared standards, shared customers) |
| | **CTA** | *Which team should I talk to?* → `/contact` |

---

### 6.7 `/sectors/food-supply-chain` — **HUB** · SCHEMA `Organization` sub-section

> This is the PRAN-competitive page. See §7 for the full deep-dive.

| # | Block | Content |
| :---: | --- | --- |
| 1 | **Hero** (M) | Reuse `sceneMedia.food`. Headline: *From source to shelf, under one chain.* |
| 2 | **Capability statement** | 3 sentences: what Alder moves, for whom, across what geography |
| 3 | **Proof band** (S) | SKUs handled · cold-storage capacity · delivery windows · coverage regions — each sourced |
| 4 | **Five capability cards** | → the five sub-pages below |
| 5 | **Categories handled** (S) | Filterable grid — the *depth* of PRAN's taxonomy without the flat-list clutter (audit §4.2) |
| 6 | **Standards & integrity** (S) | Temperature ranges, traceability, HACCP-aligned process — factual, no certification claims yet |
| 7 | **Who we supply** | Hotels · restaurants · caterers · QSR · retail · institutional/government |
| 8 | **Gallery** (M) | Real operational photography — replaces current demo gallery |
| 9 | **Related news** | 3 latest `food` category articles |
| | **CTA** | *Request capability pack* · *Talk to the food team* → `/contact` |
| | **SCHEMA** | `Organization` + `BreadcrumbList` |

---

### 6.8 Food sub-pages (6) — each `SCHEMA: Service` + `BreadcrumbList`

All six share a template: **Hero → What it is (3 lines) → How it works
(4–6 numbered steps) → Capabilities table → Proof numbers → Coverage →
Standards → Related news → Department CTA.**

| Route | H1 | Unique required content |
| --- | --- | --- |
| `/import-distribution` | *Import and distribution* | Port/entry points, customs handling, category list, import lead times, warehousing, distribution coverage map |
| `/cold-chain-logistics` | *Cold chain and logistics* | Temperature bands (chilled/frozen/ambient), capacity in m² and pallet positions, monitoring/alerting, fleet size, last-mile reach, SLA |
| `/horeca-supply` | *Supply for hotels, restaurants and caterers* | Segment breakdown (hotel / restaurant / café / catering / QSR), ordering cadence, delivery windows, account management, sample/menu support |
| `/bulk-trading` | *Bulk trading and commodities* | Commodities traded, contract types (spot/forward/tender), volume bands, incoterms, counterparties, tender participation |
| `/own-brands` | *Own and private-label brands* | Brand list, categories, where sold, co-packing capability, development process |
| `/quality-and-certifications` | *Quality and certifications* | **The gap page** — see §7.3 |

---

### 6.9 `/sectors/hospitality` — **HUB** · SCHEMA `Organization`

| # | Block | Content |
| :---: | --- | --- |
| 1 | **Hero** (M) | Reuse `sceneMedia.hospitality`. Headline: *Arrival, stay, departure — considered.* |
| 2 | **Portfolio at a glance** (S) | Properties · keys/rooms · cities · F&B outlets |
| 3 | **Four capability cards** | → sub-pages below |
| 4 | **Standards** | Service standards, housekeeping, guest-safety |
| 5 | **Gallery** (M) | Real property photography |
| 6 | **Related news** | 3 latest `hospitality` articles |
| | **CTA** | *Enquire about a stay* · *Discuss management* |

---

### 6.10 Hospitality sub-pages (4)

| Route | H1 | Unique required content | SCHEMA |
| --- | --- | --- | --- |
| `/properties` | *Our properties* | Property cards: name · city · type (owned/managed) · star rating · room count · amenities · gallery · booking/enquiry link. Filter by city and by owned/managed. | `ItemList` of `Hotel` |
| `/serviced-apartments` | *Serviced apartments* | Unit types, sizes, inclusions, stay lengths, locations, corporate-stay terms | `ItemList` of `Apartment` |
| `/dining` | *Dining* | Outlets: name · cuisine · service hours · location · reservation link. **Explicitly no rooms** — this audience segment (P5) is dining-only. | `ItemList` of `Restaurant` |
| `/development-pipeline` | *In development* | Pipeline table: project · city · type · status · target opening. Clearly labelled as planned, never as operating. | `ItemList` |

---

### 6.11 `/sectors/fuel-stations` — **HUB** · SCHEMA `Organization`

| # | Block | Content |
| :---: | --- | --- |
| 1 | **Hero** (M) | Reuse `sceneMedia.fuel`. Headline: *Fuel, retail, and the road ahead.* (existing copy — it already works) |
| 2 | **Network at a glance** (S) | Stations · regions · convenience outlets · EV points |
| 3 | **Five capability cards** | → sub-pages below |
| 4 | **Standards & safety** | Forecourt safety, inspection regime, environmental controls |
| 5 | **Related news** | 3 latest `fuel` articles |
| | **CTA** | *Find a station* · *Fleet fuel enquiry* |

---

### 6.12 Fuel sub-pages (5)

| Route | H1 | Unique required content | SCHEMA |
| --- | --- | --- | --- |
| `/network` | *The network* | Coverage map by region, station types, operating hours, growth history | `ItemList` |
| `/station-locator` | *Find a station* | Interactive map + list, filters (region, 24/7, EV, shop, car wash), deep-linkable per station. **Requires a station data source.** | `GasStation` per result |
| `/convenience-retail` | *Convenience retail* | Shop format, range categories, any food-to-go, opening hours | `ItemList` of `Store` |
| `/ev-and-fleet` | *EV charging and fleet fuel* | Charger counts and locations, connector types, tariff basis, fleet card programme, commercial contracts, API/telematics if any | `ItemList` |
| `/dealership` | *Become a dealer* | Model overview, investment expectation, support provided, eligibility, application steps, contact route | `Service` |

---

### 6.13 `/investor-relations` · SCHEMA `Organization` — **new**

> PRAN is DSE/CSE-listed and still has no IR section (audit §4.3). This page is
> a direct, low-cost differentiator for goal **G5**.

| # | Block | Content |
| :---: | --- | --- |
| 1 | Hero | *For stakeholders* |
| 2 | **Group overview** | Scale, sectors, footprint |
| 3 | **Reports & filings** (S) | Downloadable: annual report · financial statements · governance documents — as they become available |
| 4 | **Shareholder information** | Register, meeting notices, dividend history *(if applicable)* |
| 5 | **Governance** | Board composition, committee structure, policies |
| 6 | **Key figures** (S) | Small table — only audited, sourced numbers |
| 7 | **IR contact** | Dedicated e-mail + form route |
| | **CTA** | *Request the stakeholder pack* · *IR contact* |

**If no public reporting exists yet**, the page ships with the group overview,
governance, and an honest "reports will be published here" state — consistent
with the repo's no-fabrication rule. **Do not ship empty boxes.**

---

### 6.14 `/news` + `/news/[slug]` · SCHEMA `Blog`/`NewsArticle`

**Index:** category filter (All · Corporate · Food Supply Chain · Hospitality ·
Fuel Stations · Sustainability · Awards) · date · excerpt · image · pagination.

**Article:** title · date · category · hero image · body · share · related
articles · back to index.

**Data model** (§11.2) — `slug`, `publishedAt`, `category`, `locale` pair,
`title`, `excerpt`, `body`, `image`, `seo`.

**Requires:** 6–10 seed articles at launch. Empty newsrooms read as dead sites.

---

### 6.15 `/careers` + `/careers/[slug]` · SCHEMA `JobPosting`

**Index:** filter by sector and location · role cards (title · sector ·
location · type) · culture/benefits block · general application route.

**Role:** responsibilities · requirements · location · type · how to apply ·
related roles.

**Requires:** open roles (or a clear "speculative applications welcome" state),
benefits list, recruitment e-mail. **One recruitment address only** — do not
repeat PRAN's two-conflicting-emails defect (audit §5.8).

---

### 6.16 `/sustainability` · SCHEMA `AboutPage`

| # | Block |
| :---: | --- |
| 1 | Hero — *Responsibility* |
| 2 | **Pillars** (S) | Named pillars, each with 1–2 measurable commitments |
| 3 | **Vision 2030 alignment** | Explicit mapping to Kingdom programmes — the Saudi equivalent of PRAN's SDG block (audit §5.11) |
| 4 | **UN SDG mapping** | Which SDGs, and what each commitment contributes |
| 5 | **Environment** | Energy, water, waste, emissions — with baselines where known |
| 6 | **Community** | Employment, local sourcing, training |
| 7 | **Reports** | Downloadable, with publication year **shown prominently** (never ship a stale year silently) |
| | **CTA** | *Download latest report* |

---

### 6.17 `/contact` · SCHEMA `ContactPage`

**Not one mega-form.** Department-routed (this is a deliberate fix for PRAN,
audit §5.7):

| Department | Routed to | Form fields |
| --- | --- | --- |
| Food supply chain / sales | Sector team | Company · contact person · e-mail · phone · category of interest · message |
| Hospitality — stays & events | Property team | Property · dates · guests · message |
| Hospitality — management/partnerships | Development team | Company · opportunity type · message |
| Fuel — fleet & commercial | Fleet team | Company · fleet size · fuel volume estimate · message |
| Fuel — dealership | Dealer team | Name · city · capital availability · message |
| Suppliers & vendors | Procurement | Company · category · certifications held · message |
| Careers | HR | Role · e-mail · CV link/attachment |
| Investors & stakeholders | IR | Name · organisation · message |
| Media | Comms | Name · outlet · deadline · message |
| General | Reception | As relevant |

**Shared block:** address (⚠️ AWAITING) · phone (⚠️ AWAITING) · e-mail ·
working hours · map · company CR line · social links · locale switch.

**Every field labelled** — `<label>` count on PRAN's form: **0** (audit §7.4 D20).

---

### 6.18 Legal routes

| Route | Content |
| --- | --- |
| `/legal/privacy` | Data collected via forms, purpose, retention, rights, contact, cookies |
| `/legal/terms` | Site terms of use, IP, liability, governing law |
| `/legal/cr` | **Commercial registration** — legal name, CR number, licence, VAT, addresses. *This is the single highest-trust page for persona P1 and costs nothing to publish.* |

---

### 6.19 Localized 404

`src/app/[locale]/[...rest]/page.tsx` → `notFound()` →
`src/app/[locale]/not-found.tsx`, translated via a new `NotFound` namespace.

Content: *Page not found* · one line · links to Home, Sectors, News, Contact.
**Currently missing entirely** (README §9.5).

---

## 7. Food supply chain deep-dive

### 7.1 The strategic job

To convert persona **P2** (B2B buyer) and **P3** (supplier) in under two
minutes, and to be the page a KSA food importer/trader finds when searching for
what PRAN *exports* — because PRAN ships into Alder's market with **no Arabic
site at all** (audit §7.2).

### 7.2 Full hub block structure

```
┌ HERO (sceneMedia.food) ────────────────────────────────────────────┐
│ Eyebrow : FOOD SUPPLY CHAIN                                        │
│ H1      : From source to shelf, under one chain.                   │
│ Lead    : 2 lines — what we move, for whom, where                  │
│ CTA     : [Request capability pack]  [Talk to the food team]       │
├ PROOF BAND ────────────────────────────────────────────────────────┤
│ SKUs handled │ Cold storage │ Delivery window │ Regions covered    │
│ (each with source + as-of date — audit §5.3 lesson)                │
├ FIVE CAPABILITY CARDS ─────────────────────────────────────────────┤
│ Import & Distribution │ Cold Chain │ HORECA │ Bulk Trading │ Brands│
├ CATEGORIES HANDLED ────────────────────────────────────────────────┤
│ Filterable grid: Fresh · Chilled & Frozen · Dry · Beverages ·      │
│ Culinary · Dairy · Bakery · Confectionery · Equipment/Non-food     │
│ (depth of PRAN's 9→60 taxonomy, but filtered — audit §4.2)         │
├ HOW THE CHAIN WORKS (4–6 steps, numbered, diagrammatic) ───────────┤
│ Sourcing/entry → QA → Storage → Order → Transport → Delivery       │
├ STANDARDS & INTEGRITY ─────────────────────────────────────────────┤
│ Temperature bands · traceability · recall procedure ·              │
│ audit readiness · certifications (as earned — see §7.3)            │
├ WHO WE SUPPLY ─────────────────────────────────────────────────────┤
│ Hotels · Restaurants · Caterers · QSR · Retail · Institutional     │
├ COVERAGE MAP (M) ──────────────────────────────────────────────────┤
│ Regions served, hubs, delivery reach                               │
├ GALLERY (M) ───────────────────────────────────────────────────────┤
│ Real operational photography (replaces demo gallery)               │
├ RELATED NEWS ──────────────────────────────────────────────────────┤
│ 3 latest food-category articles                                    │
├ CTA ───────────────────────────────────────────────────────────────┤
│ [Request capability pack] [Supplier enquiries] [Talk to the team]  │
└────────────────────────────────────────────────────────────────────┘
```

### 7.3 The certification gap — how to handle "none / unknown"

You hold **no confirmed certifications today**. Three options, in order of
recommendation:

| Option | Verdict |
| --- | --- |
| **A. Ship `/quality-and-certifications` now with process content only** | ✅ **Recommended.** Publish the quality *system*: incoming inspection, temperature monitoring, traceability, storage hygiene, staff training, audit readiness, recall procedure. Add a clearly-labelled **"Certifications in progress"** section listing what is being pursued, with no logos and no claims. |
| B. Don't publish the page | ❌ Leaves the exact gap PRAN has (audit §5.4) — and a buyer who can't find quality information assumes the worst. |
| C. Publish badges before they exist | ❌ Violates the repo's no-fabrication rule (README §3.7) and is a reputational risk. |

**Pursuit order for KSA food operations:**

1. **SFDA food facility licence** — regulatory table-stakes for import/distribution.
2. **HACCP** — expected by every hotel and retail buyer.
3. **ISO 22000 / FSSC 22000** — the differentiator against mid-tier competitors.
4. **Halal certification** — required for relevant categories and markets.
5. **ISO 9001 / 14001 / 45001** — group-level, supports G1 and G5.

Each certificate, once earned, adds: badge + issuing body + certificate number +
expiry date + link. **Undated badges are worthless** — expiry is the proof.

---

## 8. Content intake checklist

> **Nothing in this list may be invented.** The repo's founding rule is *no
> company facts beyond the brief* (README §3.7). Items marked ⚠️ block the
> corresponding pages; everything else can ship without them.
>
> Suggested workflow: fill this in as a spreadsheet, one owner per section.

### A. Entity & legal — ⚠️ blocks `/legal/cr`, `/about`, footer

1. ⚠️ Registered legal name (exactly as on CR)
2. ⚠️ Commercial Registration (CR) number
3. ⚠️ VAT / tax registration number
4. ⚠️ Founding year
5. ⚠️ Registered address
6. ⚠️ Head office address
7. ⚠️ Primary phone
8. ⚠️ Primary e-mail
9. ⚠️ Company descriptor (one line, ≤ 120 characters)
10. Legal structure / ownership

### B. Contact & locations

11. Departmental e-mail addresses (per §6.17 — 10 routes)
12. Working hours (Sun–Thu / Sat–Sun? confirm)
13. Map coordinates for HQ
14. Social media profiles (which are actually active)
15. WhatsApp / Messenger channel, if any

### C. Leadership & governance

16. ⚠️ Board members — names, titles, approved portraits
17. ⚠️ Executive team — names, titles, approved portraits
18. ⚠️ Approved bios (2 lines each)
19. Values list (4–6, named)
20. Governance structure
21. Policies available for publication
22. Board committee structure
23. Approval authority for published content

### D. Food supply chain — **blocks all 7 food pages**

24. Categories actually handled (full list)
25. Cold-storage capacity (m² and/or pallet positions)
26. Temperature bands maintained (chilled / frozen / ambient ranges)
27. Fleet size and vehicle types
28. Delivery windows and lead times
29. Regions covered (named)
30. Warehousing locations
31. Entry points / ports used
32. Volume bands for bulk trading
33. Commodities actually traded
34. Incoterms and contract types offered
35. Own/private-label brand names
36. Co-packing capability (yes/no, capacity)
37. Number of SKUs handled
38. Number of active B2B accounts *(if publishable)*
39. Ordering process / how to open an account
40. Sample of client sectors served (anonymised if needed)

### E. Hospitality

41. Property list — name, city, owned/managed, type
42. Room counts and room types
43. Star/quality rating where applicable
44. Amenities per property
45. Booking/enquiry channel per property
46. F&B outlets — name, cuisine, hours, location
47. Serviced apartment unit types and sizes
48. Development pipeline — projects, status, target dates
49. Management agreement terms (high level, publishable)
50. Photography rights — which images are Alder-owned

### F. Fuel stations

51. Station count
52. Station list — location, region, attributes (24/7, EV, shop, wash)
53. Station data source (static list vs. API vs. Google Maps layer)
54. Convenience retail format and range
55. EV charger count, connector types, locations
56. Fleet card programme details
57. Commercial/fleet fuel contract terms (high level)
58. Dealership model — investment expectation, support, eligibility

### G. Certifications & quality — ⚠️ blocks badge display only

59. ⚠️ Any SFDA licence/registration
60. ⚠️ Any HACCP certification
61. ⚠️ Any ISO certifications (which standard, body, number, expiry)
62. ⚠️ Halal certification status
63. Quality manual / process documents available for summary
64. Audit and inspection history (publishable)

### H. Sustainability

65. Named sustainability pillars
66. Vision 2030 programme alignment
67. SDG mapping
68. Environmental baselines (energy, water, waste)
69. Report(s) and their publication year

### I. Investor relations

70. Reporting documents available
71. Shareholder structure (publishable)
72. IR contact person and address
73. Key audited figures, with source and period
74. Meeting/dividend notices, if applicable

### J. Careers

75. Open roles (title, sector, location, type)
76. Benefits list
77. Recruitment e-mail (single address)
78. Application method (form, e-mail, ATS link)
79. Graduate/entry programme, if any

### K. Brand & media

80. ⚠️ Production domain — **`{{DOMAIN}}` token used throughout this plan**
81. Official brand guidelines (palette + typefaces — currently *derived*, per `public/brand/README.md`)
82. Logo files in all required variants
83. Approved hero photography/video per sector
84. Company profile PDF / capability decks
85. Media contact and press-kit contents

---

## 9. Cross-cutting requirements

### 9.1 Media

`public/media/` already contains: hero video set (mp4/webm/720p/poster), three
scene video sets, and 10 gallery stills — **all licensed stock**, provenance in
`public/media/ASSET-LICENSES.md`.

**Rule:** stock footage may illustrate atmosphere; it may never be captioned as
an Alder facility. Current `alt` strings already say "Illustrative still" —
keep that discipline for every new asset, and add a `captions` rule to the
intake checklist: *any image showing a facility must be Alder-owned or
contractually cleared with model/property releases.*

### 9.2 Demo content removal

`src/lib/demo/*` + `DemoLabel` currently render live in `HomeScenes` with a
"Concept Preview — Illustrative Demo Content" chip, and the demo copy in
`messages/en.json` (`Home.sectors.*`, `Demo.*`) is visitor-facing.

**Launch blocker.** Removal is scoped as phase M7, item 7.4 — see §12.

### 9.3 Accessibility baseline (already good — keep it)

Skip link · semantic landmarks · focus trap in mobile nav · `prefers-reduced-motion`
gating · logical properties for RTL. **Add:** `alt` on every image (PRAN fails
at 33% — audit §7.4 D11), `<label>` on every form field (PRAN: zero), visible
focus states, 4.5:1 contrast on all body text (gold-600 on paper already meets
AA per `tokens.css`).

---

## 10. Technical plan

> ⚠️ Per `AGENTS.md`: **read the relevant guide in
> `node_modules/next/dist/docs/` before writing any Next.js code.** This section
> describes intent; the implementation must be checked against the installed
> Next 16 docs, especially around `cacheComponents` and metadata routes.

### 10.1 New files

| File | Purpose |
| --- | --- |
| `src/app/robots.ts` | `MetadataRoute.Robots` — allow all, reference sitemap |
| `src/app/sitemap.ts` | `MetadataRoute.Sitemap` — all 64 static + dynamic entries, `alternates.languages` |
| `src/app/[locale]/not-found.tsx` | Translated 404 body |
| `src/app/[locale]/[...rest]/page.tsx` | Catch-all → `notFound()` (fixes README §9.5) |
| `src/app/[locale]/[slug]/…` (news, careers) | Dynamic content routes |
| `src/lib/seo/structured-data.ts` | Typed JSON-LD builders (`Organization`, `BreadcrumbList`, `Service`, `JobPosting`, `NewsArticle`, `LocalBusiness`, `GasStation`) |
| `src/components/seo/JsonLd.tsx` | Safe script-tag renderer |
| `src/lib/content/news.ts` · `careers.ts` · `sectors/*.ts` | Typed content layer (matches the existing "typed config" pattern in `src/lib/config/`) |
| `src/components/layout/Breadcrumbs.tsx` | Nav + `BreadcrumbList` source of truth |
| `src/components/layout/CtaBand.tsx` | Shared department-routed CTA |
| `src/components/ui/StatBand.tsx` | Proof-of-scale counters (source + as-of date) |
| `src/components/ui/DataTable.tsx` | Entity, property, station tables |

### 10.2 Modified files

| File | Change |
| --- | --- |
| `src/lib/config/site.ts` | `primaryNav` → `{ href, labelKey, children? }`; `SectionId` → real routes; keep `heroMedia` / `sceneMedia` as-is |
| `src/app/[locale]/page.tsx` | Homepage keeps hero/intro/scenes/bands; gains the proof band (§6.1 #4) |
| `src/app/[locale]/layout.tsx` | Breadcrumb slot; JSON-LD `Organization` injection |
| `src/lib/seo/metadata.ts` | Per-route titles/descriptions; add `openGraph.images`; keep existing hreflang (already correct) |
| `messages/en.json` · `ar.json` | New namespaces — §11.1 |
| `scripts/verify-routes.mjs` | Assert new routes, `hreflang`, `robots`, `sitemap`, JSON-LD presence, localized 404 |
| `README.md` | **Stale** — states `heroMedia` is `null` and `public/media/` is empty; both are now false. Refresh with M3. |

### 10.3 Structured data by page

| Page type | Schema |
| --- | --- |
| Home | `WebSite` + `Organization` |
| About / Values / Sustainability | `AboutPage` |
| Leadership, group structure | `ItemList` → `Person` / `Organization` |
| Sector hubs | `Organization` (sub) |
| Food sub-pages (6) | `Service` |
| Hospitality properties | `Hotel` · `Apartment` · `Restaurant` |
| Fuel stations | `GasStation` · `Store` |
| News index / article | `Blog` / `NewsArticle` |
| Careers / role | `JobPosting` |
| Contact | `ContactPage` |
| All nested pages | `BreadcrumbList` |

### 10.4 Performance budgets (set now, enforce in CI later)

| Metric | Budget | Rationale |
| --- | --- | --- |
| HTML (compressed) | < 60 KB | PRAN: 471 KB uncompressed |
| Total initial payload | < 1.5 MB | PRAN: 14.77 MB |
| Largest image | < 250 KB | PRAN's largest: 1,284 KB |
| JS on first load | < 180 KB | PRAN: 848 KB |
| LCP (mobile, 4G) | < 2.5 s | |
| CLS | < 0.1 | requires `width`/`height` on every image — PRAN has 44/82 |

Vercel serves brotli + CDN caching by default (`docs/vercel-cicd.md`), so the
two failures that dominate PRAN's audit (no compression, uncacheable) are
structural non-issues — **but only if `NEXT_PUBLIC_SITE_URL` is set**, otherwise
canonical/hreflang/sitemap all resolve to `localhost` (README §9.6).

---

## 11. i18n content model

### 11.1 Namespaces

**Existing:** `Nav` · `Meta` · `A11y` · `Home` · `Demo` · `Footer`

**Add:**

| Namespace | Covers |
| --- | --- |
| `About` | 4 about pages |
| `Sectors` | index + 3 hubs |
| `Food` | 6 food sub-pages |
| `Hospitality` | 4 sub-pages |
| `Fuel` | 5 sub-pages |
| `Investors` | IR page |
| `News` | index + article chrome |
| `Careers` | index + role chrome |
| `Sustainability` | page |
| `Contact` | departments, form labels, validation |
| `Legal` | privacy, terms, CR |
| `NotFound` | 404 |
| `Common` | CTAs, breadcrumbs, "read more", date formats |

**Key convention:** keep the existing `camelCase` path style —
`Home.sectors.food.headlineLine1` becomes `Food.import.headlineLine1`. Headlines
stay split into `headlineLine1/2` because `LineReveal` masks per line.

### 11.2 Arabic process

1. **Translate, don't transliterate.** Arabic headlines are rewritten for
   meaning and rhythm — the repo already notes that AR headlines intentionally
   drop full stops (README §9.10).
2. **Native-speaker review required** before launch for every `H1`, `lead`, and
   `CTA`.
3. **Numbers and units:** decide once — Western digits with Arabic labels, or
   Arabic-Indic. Apply globally; never mix.
4. **Dates:** locale-formatted via `Intl.DateTimeFormat`, never hardcoded.
5. **Length:** Arabic runs ~15–20% longer than English. Every button, nav slot
   and table cell must be checked at `/ar` before merge — the existing
   `npm run verify` already asserts no English nav labels leak into `/ar`.
6. **RTL is structural, not mirrored.** The build already uses logical
   properties throughout; keep it that way.

### 11.3 Locale switching

Existing behaviour is correct: real `<a>` links, pathname preserved, prefix
swapped only. Keep `localePrefix: "always"` + `localeDetection: false`.

---

## 12. Build phases

> Each phase ends with the full quality gate from README §2:
> `npm run typecheck && npm run lint && npm run build && npm run verify`

### M3 — Foundation & discoverability

**Scope:** infrastructure that every later phase depends on.

- [ ] Set `NEXT_PUBLIC_SITE_URL` in `.env.local` (⚠️ pending domain)
- [ ] `src/app/robots.ts` + `src/app/sitemap.ts`
- [ ] Localized 404: `not-found.tsx` + `[...rest]` catch-all
- [ ] JSON-LD foundation: `structured-data.ts` + `JsonLd.tsx` + `Organization` on home
- [ ] Rewire `primaryNav` to real routes; add Breadcrumbs component
- [ ] Nav route targets for all 32 static templates (unbuilt routes → nearest parent, never a dead link)
- [ ] Per-route `generateMetadata` for every existing page
- [ ] Refresh stale `README.md` (heroMedia, media inventory, route list)
- [ ] Extend `scripts/verify-routes.mjs`

**Files:** `site.ts`, `metadata.ts`, `layout.tsx`, `page.tsx`, new `robots.ts`,
`sitemap.ts`, `not-found.tsx`, `[...rest]/page.tsx`, `structured-data.ts`,
`JsonLd.tsx`, `Breadcrumbs.tsx`, `verify-routes.mjs`, `README.md`

**Done when:** gate green · `/ar/nonexistent` returns translated 404 ·
`/sitemap.xml` 200 with all live routes · `robots.txt` references it · home page
contains `Organization` JSON-LD · no nav link 404s.

---

### M4 — About tree + sector hubs

**Scope:** converts the three `SectionId` anchors into real hubs; builds the
About tree.

- [ ] `/about`, `/about/leadership`, `/about/group-structure`,
      `/about/values-and-governance`
- [ ] `/sectors` index
- [ ] Three hubs: `/sectors/food-supply-chain`, `/hospitality`, `/fuel-stations`
      — each reusing `Section` + `Container` + `LineReveal` + `useScopedGsap`
      patterns already proven in `SectorScene`
- [ ] `StatBand` proof component (source + as-of date built in)
- [ ] Sector sub-nav component
- [ ] `About`, `Sectors` namespaces in `en.json` + `ar.json`

**Blocked by:** intake items **A1–A10, C16–C23, D24–D40, E41–E50, F51–F58**

**Done when:** gate green · every hub answers its 10-second question ·
all three hubs fully translated · zero demo labels on these routes.

---

### M5 — Food supply chain sub-pages ⭐ *the PRAN-competitive set*

**Scope:** the six pages that decide goal **G2** in your largest sector.

- [ ] `import-distribution`, `cold-chain-logistics`, `horeca-supply`,
      `bulk-trading`, `own-brands`, `quality-and-certifications`
- [ ] Shared `CapabilityPage` template (§6.8) — one component, six configs
- [ ] Filterable categories grid
- [ ] Coverage map component
- [ ] `Service` JSON-LD on all six
- [ ] `Food` namespace in both locales

**Blocked by:** intake items **D24–D40** and **G59–G64**

**Done when:** gate green · a HORECA buyer can answer "can they supply my
category at my volume" without contacting anyone · `/ar` versions reviewed by a
native speaker · no certification claim without a number and an expiry date.

---

### M6 — Hospitality + fuel sub-pages

**Scope:** nine pages covering goals **G2** and **G3**.

- [ ] Hospitality: `properties`, `serviced-apartments`, `dining`,
      `development-pipeline` — with `Hotel` / `Apartment` / `Restaurant` JSON-LD
- [ ] Fuel: `network`, `station-locator`, `convenience-retail`, `ev-and-fleet`,
      `dealership` — with `GasStation` JSON-LD
- [ ] Station locator (static list first; API layer later — the repo's stated
      seam for a "fuel station database")
- [ ] `Hospitality` + `Fuel` namespaces in both locales

**Blocked by:** intake items **E41–E50, F51–F58**, plus **property and station
photography**

**Done when:** gate green · every operating property and station is findable in
both locales · `development-pipeline` never presents a planned property as
operating · locator degrades to a readable list with JavaScript disabled.

---

### M7 — News, careers, IR, sustainability, contact, legal + demo removal

**Scope:** the tail sections and the launch blockers.

- [ ] `/news` + `/news/[slug]` with category filtering, `NewsArticle` JSON-LD,
      **6–10 seed articles**
- [ ] `/careers` + `/careers/[slug]` with `JobPosting` JSON-LD
- [ ] `/investor-relations`
- [ ] `/sustainability`
- [ ] `/contact` with department routing + labelled fields
- [ ] `/legal/privacy`, `/legal/terms`, `/legal/cr`
- [ ] **7.4 Launch blocker — remove demo content:**
      - delete `src/lib/demo/` and `src/components/ui/DemoLabel.tsx`
      - remove `Home.sectors.*` illustrative copy and the entire `Demo`
        namespace from `messages/en.json` + `ar.json`
      - replace demo galleries with real, rights-cleared photography
      - remove the `chip` from `HomeScenes.tsx`
- [ ] `News`, `Careers`, `Investors`, `Sustainability`, `Contact`, `Legal`,
      `NotFound`, `Common` namespaces in both locales

**Blocked by:** intake items **B11–B15, H65–H69, I70–I74, J75–J79, K80–K85**
plus seed articles and roles

**Done when:** gate green · **zero occurrences of "Concept Preview", "demo",
"illustrative" or "sample" anywhere in the built output** · every form field
has a `<label>` · all four legal pages live · IR page honest about what exists.

---

### Phase summary

| Phase | Routes added | Cumulative pages (×2 locales) | Key risk |
| :---: | --- | :---: | --- |
| **Today** | 1 (`/`) | 2 | — |
| **M3** | +4 infrastructure | 2 (+robots, sitemap, 404) | Domain still unset |
| **M4** | +8 | **18** | **Content intake — biggest blocker** |
| **M5** | +6 | **30** | Certification claims discipline |
| **M6** | +9 | **48** | Station/property data quality |
| **M7** | +9 | **66** | Demo removal must be verified, not assumed |

---

## 13. KPIs & measurement

### 13.1 Instrumentation (add with M3)

| Event | Fires when | Answers |
| --- | --- | --- |
| `section_view` | Each homepage/sector section enters viewport | Is anyone reading the proof band? |
| `capability_cta_click` | Any department CTA | Which sector converts? |
| `form_start` / `form_submit` | Contact form | Where does G2 leak? |
| `locale_switch` | EN↔AR switch | Is the Arabic audience engaged? |
| `station_lookup` / `property_view` | Locator and property pages | G3 volume |
| `role_view` / `apply_click` | Careers | G4 funnel |
| `report_download` | IR / sustainability PDFs | G5 |
| `search` | Site search (if added) | Content gaps |

### 13.2 Targets — first 90 days post-launch

| Goal | KPI | Target |
| :---: | --- | --- |
| G1 | Bounce rate on `/` and `/about` | < 55% |
| G1 | `Organization` + `AboutPage` rich results | Indexed, no errors in Search Console |
| G2 | Form submissions routed by department | ≥ 10 qualified/month |
| G2 | Food hub → contact CTA conversion | ≥ 3% |
| G3 | Station locator usage | ≥ 100 lookups/month |
| G4 | Careers page → apply click | ≥ 8% |
| G5 | IR / profile pack downloads | ≥ 20/month |
| — | `/ar` share of sessions | tracked from day one (PRAN: 0%) |
| — | Indexed pages (both locales) | 100% of sitemap |
| — | Core Web Vitals | all green on mobile |

### 13.3 Review cadence

| Cadence | Activity |
| --- | --- |
| **Weekly** (first 6 weeks) | Gate results · indexation · console errors · form routing |
| **Monthly** | KPI dashboard · content gaps vs. intake checklist · PRAN monitoring (audit §9) |
| **Quarterly** | Re-run competitor audit · re-check all intake items for freshness · verify every published number still matches its source |

---

## Appendix A — Quick reference: what to copy from PRAN, and what to reject

**Copy:** certification wall · coverage map · newsroom with real dates ·
catalogue/capability downloads · SDG-style framework mapping · deep-but-structured
taxonomy · proof-of-scale counters.

**Reject:** flat duplicate brand lists · demo content in production ·
contradictory numbers · mixed-language feeds · one mega contact form ·
uncacheable/uncompressed delivery · empty mission statements · undated awards.

**Beat them outright on:** Arabic/RTL · technical SEO · performance ·
accessibility · content accuracy · investor relations · B2B routing.

---

## Appendix B — `{{DOMAIN}}` placeholder index

Every occurrence of `{{DOMAIN}}` in this plan and in future code must be
replaced once the production domain is decided (intake item **K80**):

- `NEXT_PUBLIC_SITE_URL` in `.env.local`
- `siteConfig.defaultOrigin` in `src/lib/config/site.ts`
- `alternates.languages` in `src/lib/seo/metadata.ts` (derived from env — no
  change needed once env is set)
- Absolute URLs in `src/app/sitemap.ts`
- OG image absolute URLs
- Footer legal links, `mailto:` and `tel:` values

---

*Companion document: [`competitor-audit-pran-foods.md`](./competitor-audit-pran-foods.md)*
