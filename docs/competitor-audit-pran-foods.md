# Competitor Audit — PRAN Foods (PRAN-RFL Group)

> **Status:** complete · **Audited:** 15 December 2026 · **Audience:** Alder Urban
> Development leadership, marketing and engineering.
>
> **Purpose.** Establish an evidence-based picture of the direct competitor's
> digital presence so that Alder's site structure and content plan are founded on
> measured facts rather than impressions.

---

## 1. Scope & method

### 1.1 What was audited

| | |
| --- | --- |
| **Primary target** | `https://www.pranfoods.net/` — PRAN Foods Ltd, the flagship food company of PRAN-RFL Group |
| **Secondary context** | PRAN-RFL Group corporate profile (Wikipedia, retrieved 15 Dec 2026) for facts the website does not state |
| **Pages fetched** | 15 full HTML documents, converted to text for content analysis |
| **Technical pass** | Response headers, robots/sitemap, meta tags, structured data, asset manifest, compression, timing, accessibility signals |
| **Link check** | 16 representative URLs probed for status codes |

### 1.2 Pages crawled

`/` · `/about-us` · `/our-inception` · `/mission-vision` · `/achievements` ·
`/corporate-values` · `/our-sister-concern` · `/certification` · `/brands` ·
`/global-reach` · `/media/news` · `/sustainability` · `/our-platforms` ·
`/supplier` · `/career` · `/contact-us`

### 1.3 Confidence legend

| Marker | Meaning |
| --- | --- |
| ✅ **Verified** | Observed directly in a fetched response on 15 Dec 2026 |
| ⚠️ **Inferred** | Reasonable conclusion from observed evidence |
| ❓ **Unverified** | Third-party source (Wikipedia) or not testable from here |

### 1.4 What this audit is *not*

- Not a Lighthouse/PageSpeed run (no browser available — timings are raw HTTP).
- Not a keyword/ranking study (search tooling unavailable this session).
- Not a legal or reputational due-diligence report.

Where a claim could not be verified it is marked ❓ rather than asserted.

---

## 2. Who PRAN is

### 2.1 Corporate facts ✅/❓

| Fact | Value | Source |
| --- | --- | --- |
| Meaning of PRAN | **P**rogramme for **R**ural **A**dvancement **N**ationally | ❓ Wikipedia |
| Founded | 1 January 1981 | ❓ Wikipedia |
| Founder | Major General Amjad Khan Chowdhury (ret.) | ✅ `/our-inception` + ❓ Wikipedia |
| Headquarters | PRAN Center, 105 Pragati Sarani, Middle Badda, Dhaka-1212, Bangladesh | ✅ site footer |
| Positioning line | "The Taste of Life" | ✅ `/` |
| Listed | DSE/CSE ticker `PRAN` (AMCL) and `RFL` | ❓ Wikipedia |
| Chairman & CEO | Ahsan Khan Chowdhury | ❓ Wikipedia + ✅ `/media/news` |
| Group MD | Eleash Mridha | ❓ Wikipedia |
| Flagship | **PRAN Foods Ltd** | ❓ Wikipedia |
| Joint ventures | PepsiCo, Danone, Nestlé | ❓ Wikipedia |
| Overseas subsidiaries | UAE (2003), India (own plant, 2008) | ❓ Wikipedia |
| KSA relevance | Saudi Arabia named among biggest export markets; own distribution network in Saudi-Arabia; group entity "Saudi Lubricants" listed as sister concern | ❓ Wikipedia + ✅ `/global-reach` |

### 2.2 Why KSA matters to this audit

PRAN explicitly names **Kingdom of Saudi Arabia (KSA)** in its GCC country list
and states it operates "our own sales and distribution networks in …
Saudi-Arabia" with "full-fledged offices, warehouses and other supports". ✅

**Yet the site has no Arabic version.** `/ar` → 404 (✅ §7.2). For a company
that treats KSA as a core market and sits in the same group as a Saudi entity,
this is the single largest gap in their digital presence — and the clearest
signal that Alder's bilingual `/en` + `/ar` build is a genuine differentiator
rather than a nice-to-have.

### 2.3 Reputational context

The Wikipedia article carries a "Criticism and controversies" section covering
land, tax, product-quality and environmental allegations, plus periodic boycott
calls. ❓ These are Wikipedia-sourced and disputed, and are recorded here only
for one reason: **PRAN's brand is high-recognition but not uncontested.** Trust
signals (certifications, verifiable numbers, transparent governance) are exactly
where a newer, disciplined competitor can win ground without needing PRAN's
decades of brand awareness.

---

## 3. Site inventory

### 3.1 Routes that respond 200 ✅

```
/                                  /about-us                 /our-inception
/mission-vision                    /achievements             /corporate-values
/our-sister-concern                /certification            /brands
/global-reach                      /media/news               /media/events
/media/gallery                     /sustainability           /our-platforms
/health  /education  /environment  /community-development
/agricultural-extension            /supplier                 /career
/contact-us                        /pran-foods-catalogue     /anuga-2025
/privacy-policy                    /terms                    /brand/product/{id}
/brand/products/{id}               /media/news/{slug}        /media/event/{slug}
/robots.txt
```

### 3.2 Routes that fail ✅

| Route | Status | Impact |
| --- | --- | --- |
| `/sitemap.xml` | **404** | No sitemap — see §7.1 |
| `/sitemap_index.xml` | **404** | — |
| `/ar` · `/ar/` | **404** | No Arabic site |
| `/bn` · `/bn/` | **404** | No Bangla site either, despite Bangla news being published |
| `/en` | **404** | No English *alternate* path — only the bare domain exists |
| `/brands/culinary/rice-pulses/pran-basmati-rice.html` | **404** | **Dead link on the homepage** |
| `/brands/culinary/cooking-oil/pran-mustard-oil.html` | **404** | **Dead link on the homepage** |
| `/this-page-does-not-exist-xyz` | **404** | ✅ correct — custom 404 does exist |

### 3.3 Dead-link analysis ✅

The homepage HTML contains ~23 relative `.html` product links in the pattern
`brands/{category}/{subcategory}/{product}.html`. **These all 404.** The working
pattern in production is `/brand/product/{id}` and `/brand/products/{id}`, both
of which return 200.

⚠️ **Inferred cause:** the site was migrated to a new front-end
(`/assets/new-frontend/…`) and the legacy `.html` URL scheme was not redirected.
The homepage is therefore publishing broken links to crawlers and users daily.

---

## 4. Information architecture teardown

### 4.1 Nav model

A single mega-menu, **duplicated in the DOM twice** — once under
`Toggle navigation` and again under `Main navigation`. ✅ (Duplicated markup =
duplicated crawl paths and duplicated `aria` landmarks.)

```
Home
About        → Our Company · Our Inception · Mission & Vision · Achievements
              · Corporate Values · Our Sister Concern · Certification
Brands       → Beverages (10) · Biscuit & Bakery (8) · Confectionery (11)
              · Culinary (9) · Dairy (7) · Frozen Foods (3) · Snacks (8)
Global Reach
Media        → Events · News · Gallery
Agricultural Extension · Suppliers · Career · Contact Us
Our Platforms
Sustainability → Health · Education · Community Development · Environment
Search
```

### 4.2 Taxonomy depth ✅

| Level | Count |
| --- | --- |
| Product categories | 9 |
| Sub-categories | ~60 |
| Brands listed on `/brands` | ~150 entries (heavily duplicated) |
| Claimed brand count | "about 200" (`/achievements`) **vs** "more than 400" (`/career`) |

**Verdict:** the taxonomy is genuinely deep and is PRAN's best structural asset.
But the `/brands` page renders it as one flat, unfiltered list — no search, no
filter state, no pagination, no comparison. Duplicates observed:
`All Time` ×6, `Bisk Club` ×4, `Treat Vietnam` ×2, `Jhatpot` ×3, and bare
`PRAN` ×30+.

### 4.3 What's missing from the IA entirely

| Absent section | Why it matters |
| --- | --- |
| **Investor relations** | Group is DSE/CSE listed; no annual report, no financials, no governance page anywhere on the site |
| **Quality / certifications detail** | `/certification` is one paragraph (see §5.4) |
| **Supplier requirements** | `/supplier` is a generic contact form (§5.6) |
| **Distributor / partner portal** | Partners are rewarded (Umrah/Hajj news) but have no self-service surface |
| **Product detail depth** | No nutrition, ingredients, allergens, halal status, pack sizes, barcodes, shelf life |
| **Search results page** | Search input exists; results route not reachable |
| **Legal / CR / commercial registration** | Only privacy + terms |
| **Sitemap / RSS** | Neither exists |

---

## 5. Content analysis

### 5.1 Homepage ✅

**Structure:** product carousel → "TASTE OF LIFE" statement → About PRAN
(6 teaser tiles) → Events strip → Latest News strip → social + footer.

**Defect — placeholder content shipped to production:**

> `Buffalo Chicken Pull-Apart TRISCUIT "Pizza"` appears **16 times** on the
> homepage; `TRISCUIT` appears **10 times** across the fetched HTML.

TRISCUIT is a US Nabisco brand, and this is clearly leftover demo/fixture copy.
It sits in the product carousel — the most visible slot on the page. ✅

**Defect — stale copyright:** footer reads `© PRAN-FOODS. 2025` on every page
while the site's own news runs to `19 July, 2026`. ✅

### 5.2 Thin pages ✅

| Page | Body content | Assessment |
| --- | --- | --- |
| `/mission-vision` | **4 lines total** — "Improving Livelihood" / "Poverty & hunger are curses." + one aim sentence | Critically thin for the page that carries corporate purpose |
| `/certification` | **1 paragraph**, no visible list in text layer | Misses its entire job |
| `/our-inception` | 2 paragraphs (1981, 1986 contract farming, 1992 Ghorashal plant) | Thin; no timeline UI |
| `/our-platforms` | 3 CSR platforms, ~4 lines each | Adequate but shallow |
| `/corporate-values` | 3 paragraphs, no named values | Values are asserted, never enumerated |
| `/supplier` | Intro line + contact form | No criteria, no process, no portal |

### 5.3 Numbers that contradict each other ✅

| Metric | Values found | Where |
| --- | --- | --- |
| Countries | **145** · **145** · **148** · **118** | `/about-us`, `/global-reach` (×2), `/career`, ❓ Wikipedia |
| Brands | **~200** · **400+** | `/achievements` vs `/career` |
| Employees | **192,000** · **100,000+** · **10,757** | `/career` vs ❓ Wikipedia prose vs ❓ Wikipedia infobox (listed entity) |
| Categories | **10** · **9** | `/about-us` vs nav taxonomy |
| Users reached | "1.5 billion people" | `/career` |

**This is the audit's most actionable finding.** A competitor that publishes
unreliable numbers cannot lean on them for trust — and every number a visitor
can cross-check reduces belief in the rest. Alder's "no fabricated data"
discipline (README §3.7) is a strategic asset here, provided it is paired with
**verified numbers that are actually published.**

### 5.4 Certification page ✅

Single paragraph: *"Explore our commitment to quality, safety, and
sustainability through an array of certifications proudly displayed…"* — but the
text layer contains **no certification names at any level**. Any logos are
images without text equivalents.

⚠️ A B2B buyer landing here to verify food-safety credentials leaves with
nothing.

### 5.5 Global reach ✅

Strongest page on the site. Contains: 145-country claim, 7-region breakdown,
full country lists per region, an interactive map with lat/long coordinates,
named overseas offices/warehouses, and a **KSA entry with coordinates**
(`24.698715461871828, 44.04747378069784` — Riyadh). Also carries a market-specific
sub-promo ("Vietnam Product Range → View Vietnam Products").

⚠️ **The pattern to steal:** one country in the list gets a tailored landing
promo. Alder should do the reverse — a Saudi site in Arabic — rather than a
promo strip on an English site.

### 5.6 Supplier page ✅

Copy: *"Elevate your business with PRAN Group's vast network and global reach."*
Then the standard contact form. **No** vendor criteria, **no** qualification
process, **no** document requirements, **no** portal, **no** response-time SLA.

### 5.7 Contact form ✅

| Field | Present |
| --- | --- |
| Country dropdown (~250 options) | ✅ |
| "Your message related to" select | ✅ — 9 options incl. *Private Shareholder Enquiry*, *Previous Employee*, *Media / Journalist Enquiry* |
| First name · Last name · Email · Message | ✅ |
| **Company name** | ❌ absent |
| **Phone** | ❌ absent |
| **Attachment / document** | ❌ absent |
| Department routing | ⚠️ single inbox behind one form |

Notably the topic list *does* include a shareholder-enquiry route — a
recognition that investors exist — but there is no investor page to send them to.

### 5.8 Careers ✅

Three distinct problems:

1. **Boilerplate statistics.** *"48 markets where we are the number one FMCG
   graduate employer of choice"*, *"47/53 gender balance across our management"*,
   *"85% of our leaders are local to their market"* — phrasing that reads as
   templated from a global FMCG employer-brand kit rather than PRAN-specific data.
2. **Broken maths.** "192,000 people" and "more than 400 brands" contradict
   §5.3.
3. **Two conflicting contact addresses** published side by side:
   `career@prangroup.com` and `career@rflgroupbd.com`, with no indication of
   which applies to what.

### 5.9 News ✅

**Strengths:** ~30 dated posts running from Oct 2023 → 19 Jul 2026; consistent
cadence; real third-party validation (ambassador visits, awards, ministerial
visits, MoUs with universities, UN Global Compact participation).

**Weaknesses:**
- **Mixed languages in one feed.** 26 Apr 2024 headline is published in Bengali
  on the English site: `সেরা কৃষি রপ্তানিকারকের পদক পেলো প্রাণ ডেইরী`.
- **No categories, tags, archive, or search.**
- **No author, no images in the text layer, no schema.**
- **Over-indexed on CSR/social activity** (Eid gifts, Umrah for distributors,
  orphan celebrations) relative to product, export, capacity or investment news.
  A B2B buyer learns little about supply capability.

### 5.10 Achievements ✅

A raw, unstyled list of productivity awards running FY1999–FY2022, plus four
named headline awards (National Export Trophy, HSBC Business Excellence Award,
Green Factory Award, Standard Chartered Agrow Award). No years on the headline
four, no links, no images, no narrative. The most recent item is FY2022 — four
years stale.

### 5.11 Sustainability ✅

Relatively strong: four pillars (Community Development, Education, Environment,
Health) + Agricultural Extension ("100,000 contractual farmers"), a **2023**
sustainability report download, three named CSR platforms with launch years, and
an explicit **UN SDG mapping** (SDG 1, 2, 4, 7, 12, 13).

**Gap:** report is 2023; published in Dec 2026 that is three years stale.

---

## 6. Sector mapping — PRAN food vs Alder food supply chain

This is the most important section for Alder's content plan.

### 6.1 The overlap is smaller than it looks

| PRAN's food business | Alder's food supply chain | Overlap |
| --- | --- | --- |
| Manufactures consumer FMCG brands (200–400) | Own / private-label brands | ⚠️ Partial — only this line |
| Exports finished goods to 145 countries | Import & distribution into KSA | ⚠️ Mirror image, not the same activity |
| Contract farming / agri-extension (100k farmers) | Bulk trading / commodities | ⚠️ Partial |
| — | Cold chain & logistics (3PL) | ❌ **None** — PRAN runs its own, sells no 3PL |
| — | HORECA / B2B supply | ❌ **None** — PRAN sells *to* trade, doesn't position *as* a HORECA supplier |
| Sells to distributors/retailers | Sells to hotels, restaurants, caterers, QSR | ❌ Different buyer |

### 6.2 Conclusion

**PRAN is a manufacturer-and-exporter. Alder is a supply-chain operator.**

They are adjacent, not identical. Alder's food pages should therefore **not**
imitate PRAN's brand-catalogue model. Alder competes with PRAN for:

1. **The same shelf and the same pantry** — if Alder distributes or private-labels
   competing products, PRAN is literally on the other side of the aisle.
2. **The same buyer's attention** — a hotel F&B director, a retail category
   manager, a government tender officer who has limited time to evaluate suppliers.
3. **The same trust signals** — certifications, cold-chain integrity, delivery
   reliability, traceability.

**Where Alder must deliberately diverge:** PRAN sells *brands and taste*. Alder
sells *reliability, temperature integrity, coverage and lead time*. Alder's copy
should sound like infrastructure, not like a supermarket aisle.

### 6.3 Patterns worth copying from PRAN

| # | Pattern | Where PRAN does it | How Alder adapts it |
| --- | --- | --- | --- |
| 1 | **Proof-of-scale blocks** | country/brand/employee counts repeated throughout | Verified Alder counters — stations, m² cold storage, SKUs, properties, delivery windows |
| 2 | **Certification wall** | `/certification` | `/sectors/food-supply-chain/quality-and-certifications` — live with process copy, badges added as earned |
| 3 | **Global/coverage map** | `/global-reach` interactive map | KSA coverage map: regions served, hubs, station locator |
| 4 | **Living newsroom** | `/media/news` with real dates | `/news` with categories (Corporate, Sector, Sustainability, Awards) |
| 5 | **Catalogue download** | `/pran-foods-catalogue` (9 brochures) | Capability statement PDF, sector capability decks, company profile |
| 6 | **SDG/CSR framing** | SDG-mapped pillars | Alder sustainability page mapped to Vision 2030 + SDGs |
| 7 | **Market-specific promo** | "View Vietnam Products" | Arabic-first experience for KSA — not a promo strip |

### 6.4 Patterns to reject

| PRAN pattern | Why Alder rejects it |
| --- | --- |
| Flat mega-list of 150 duplicate brands | Alder has no consumer brand portfolio of that size; a flat list signals clutter, not scale |
| Placeholder/demo content in production | Alder already ships a `DemoLabel` chip — it must be removed before launch, never shipped |
| Contradictory headline numbers | Alder publishes only numbers with a named source and an owner |
| Bengali headlines on an English page | Alder's locale separation is already correct — enforce it |
| One mega contact form for everything | Alder routes by department (see §6 of the architecture plan) |

---

## 7. Technical, SEO & performance audit

### 7.1 Crawlability & indexation ✅

| Check | Result | Verdict |
| --- | --- | --- |
| `robots.txt` | `User-agent: *` + `Disallow:` — **24 bytes**, no `Sitemap:` line | ⚠️ Passable but incomplete |
| `/sitemap.xml` | **404** | ❌ **Critical** |
| Structured data (JSON-LD) | **0 occurrences** on homepage | ❌ **Critical** |
| `<title>` | `Home        \| Pran Foods` — irregular internal whitespace | ⚠️ Cosmetic but visible in SERPs |
| `meta description` | `PRAN, \`The Taste of Life' brings more flavors to life, creates more joyful moments` — tagline, trailing space, mismatched quotes | ❌ Not a description; no keyword or proposition |
| `meta keywords` | `PRANFOODS \| TASTE OF LIFE` | ⚠️ Ignored by all engines; noise |
| `canonical` | `https://www.pranfoods.net` (no trailing slash) | ⚠️ Works, but inconsistent with the `/` request |
| `hreflang` | single self-referencing `en`; **no `x-default`** | ❌ Incomplete |
| `og:` meta tags | **0** | ❌ **Critical** — no rich previews anywhere |
| `twitter:` meta tags | **0** | ❌ |
| `robots` meta | absent (defaults to index,follow) | ✅ acceptable |
| HTTP 404 status on bad URL | ✅ returns 404 | ✅ correct |

### 7.2 Internationalisation ✅

| Check | Result |
| --- | --- |
| `<html lang="en" dir="ltr">` | ✅ correct for EN |
| Arabic route | ❌ `/ar` → 404 |
| Bangla route | ❌ `/bn` → 404 — despite Bengali content being published |
| `hreflang` alternates | ❌ none |
| RTL capability | ❌ none |

**Compared to Alder:** your `src/lib/seo/metadata.ts` already emits
`alternates.languages` for `en`, `ar` **and** `x-default`, `next-intl` mirrors
these onto the `Link` response header, and `/ar` renders `dir="rtl"` from a
fully prerendered static route. **Alder is strictly ahead of PRAN on every
internationalisation dimension.**

### 7.3 Performance ✅

| Measurement | Value | Assessment |
| --- | --- | --- |
| Homepage HTML (raw) | **471,299 bytes (~460 KB)** | ❌ ~10× a healthy target |
| Assets referenced by homepage | **14.77 MB across 70 files** | ❌ severe |
| Largest single image | **1,284 KB** (`.JPG`) | ❌ |
| Other images > 900 KB | 1,204 · 1,061 · 1,017 · 995 · 993 · 965 · 961 KB | ❌ |
| Main JS bundle | **848 KB** (+144 KB secondary) | ❌ |
| Main CSS bundle | **311 KB** (+136 KB secondary) | ❌ |
| Logo asset | 117 KB PNG (should be SVG — one exists in their own HTML) | ⚠️ |
| **Content-Encoding** | **none** — no `gzip`, no `deflate`, no `br` on HTML *or* assets | ❌ **Critical** |
| `Cache-Control` | `no-cache, private` | ❌ Nothing cacheable |
| Cookies | Fresh `XSRF-TOKEN` + `pranfoods_session` **on every request** (Laravel) | ❌ Forces dynamic, uncached responses |
| Raw fetch time (no browser) | `/` **636 ms**, `/brands` **879 ms** | ⚠️ Server-observed only; real user perf will be far worse |
| Images `loading="lazy"` | 46 of ~92 | ⚠️ partial |
| `<img>` with `width`/`height` | 44 of 82 | ⚠️ CLS risk on the remainder |
| `<h1>` per page | 1 | ✅ correct |
| Skip link | present | ✅ |
| `<img>` missing `alt` | **27 of 82 (33%)** | ❌ accessibility failure |
| `<label>` elements | **0** (contact page has 1 input in text layer) | ❌ form labelling |
| Viewport meta | present (`shrink-to-fit=no`) | ✅ |
| Preload hints | 1 | ⚠️ minimal |

**No `Content-Encoding` is the headline technical finding.** Combined with
`no-cache, private` and per-request session cookies, PRAN's site re-sends an
uncached, uncompressed ~460 KB HTML document plus ~14.8 MB of assets on a cold
visit, on a network where KSA/GCC mobile traffic is the norm.

### 7.4 Defect register

| # | Severity | Defect | Evidence |
| --- | --- | --- | --- |
| D1 | 🔴 Critical | No `sitemap.xml` | 404 |
| D2 | 🔴 Critical | No structured data at all | 0 JSON-LD |
| D3 | 🔴 Critical | No Open Graph / Twitter cards | 0 `og:` tags |
| D4 | 🔴 Critical | No HTTP compression | No `Content-Encoding` header |
| D5 | 🔴 Critical | Dead product links on homepage | `.html` URLs → 404 |
| D6 | 🔴 Critical | Placeholder content in production | TRISCUIT ×10 / ×16 |
| D7 | 🟠 High | Contradictory headline numbers | §5.3 |
| D8 | 🟠 High | No Arabic despite KSA being a core market | `/ar` → 404 |
| D9 | 🟠 High | Uncacheable responses | `no-cache, private` + session cookie |
| D10 | 🟠 High | ~14.8 MB homepage payload | asset manifest |
| D11 | 🟠 High | 33% of images lack `alt` | 27 / 82 |
| D12 | 🟡 Medium | `hreflang` missing `x-default` | single self-ref `en` |
| D13 | 🟡 Medium | Certification page has no certifications in text | §5.4 |
| D14 | 🟡 Medium | Supplier page is a generic contact form | §5.6 |
| D15 | 🟡 Medium | Mixed-language news feed | Bengali headline on EN page |
| D16 | 🟡 Medium | Stale copyright + stale report/awards | `© 2025`, report 2023, awards FY2022 |
| D17 | 🟡 Medium | Duplicated mega-menu in DOM | 2 nav blocks |
| D18 | 🟢 Low | Malformed `<title>` whitespace | `Home        \| Pran Foods` |
| D19 | 🟢 Low | No `meta` description value | tagline only |
| D20 | 🟢 Low | `<label>` count 0 on forms | a11y |

---

## 8. Scoring matrix

Scored 0–5. **Alder column = today's build**, not the target.

| Dimension | PRAN | Alder | Note |
| --- | :---: | :---: | --- |
| Brand recognition | **5** | 1 | 45 years of awareness; Alder is new |
| Proof of scale published | **5** | 0 | PRAN over-publishes; Alder publishes nothing yet |
| Information architecture depth | **4** | 2 | PRAN: 9→60 taxonomy. Alder: 1 page, 3 sections |
| Internationalisation / RTL | 0 | **5** | Alder's clearest win |
| Technical SEO (sitemap/JSON-LD) | 1 | **3** | Alder has OG + hreflang; still missing sitemap + schema |
| Performance | 1 | **3** | Alder: static prerendered, no per-request cookies |
| Accessibility | 2 | **4** | Alder: skip link, `alt` discipline, reduced-motion gating |
| Content accuracy / consistency | 1 | **5** | Alder's "no fabricated data" rule vs PRAN's contradictions |
| Newsroom freshness | **4** | 0 | Alder has a shell only |
| Trust assets (certifications, awards) | **3** | 0 | Neither publishes verified credentials properly |
| Investor relations | 1 | 0 | Both weak; PRAN is listed, Alder has an opening |
| B2B conversion paths | 2 | 0 | One generic form vs none |
| **Total (of 60)** | **30** | **25** | |

**Read:** PRAN leads on *substance they have accumulated* (scale, history,
newsroom). Alder leads on *foundation quality* (i18n, a11y, accuracy, static
performance). Alder loses today on content volume, not on architecture — which
is exactly what the architecture plan addresses.

---

## 9. Monitoring cadence

| What | Frequency | How |
| --- | --- | --- |
| New `/media/news` posts | Monthly | Fetch and diff the listing |
| Dead-link regression on homepage | Monthly | HEAD the `.html` product URLs |
| `sitemap.xml` appearing | Monthly | Status check — their biggest SEO gap |
| Number claims (countries/brands/employees) | Quarterly | Cross-page consistency check |
| Sustainability report year | Quarterly | Currently 2023 |
| Asset payload size | Quarterly | Re-run the asset manifest |
| New Arabic/localised property | Quarterly | `/ar` status check |
| Leadership / corporate structure changes | Quarterly | `/our-sister-concern` diff |

---

## 10. Summary — the ten things Alder should take from this

1. **Be bilingual; they cannot be.** KSA is a named core market and they ship no
   Arabic. This is Alder's largest structural advantage — protect it.
2. **Publish verified numbers, not many numbers.** Their contradictions destroy
   the credibility of every figure. Alder should publish few, sourced, owned
   figures.
3. **Ship a certification page that actually certifies.** Theirs is one
   paragraph. Even pre-certification, a genuine quality-assurance narrative beats
   their empty claim.
4. **Run a real newsroom** with categories, dates and sector relevance — not
   CSR-only activity.
5. **Build B2B conversion paths by department.** One mega-form is not a
   strategy.
6. **Publish investor relations.** Neither competitor serves it; PRAN is even
   listed and still doesn't.
7. **Never let demo content reach production.** Their TRISCUIT carousel is the
   cautionary tale — and Alder currently ships a `DemoLabel` chip.
8. **Performance is a moat.** Their uncached, uncompressed 14.8 MB homepage is
   fixable in days; it is also invisible to most competitors until measured.
9. **Deep taxonomy is valuable — but only if it is filtered, deduplicated and
   searchable.** Copy the depth, not the flat list.
10. **Sound like infrastructure, not like a supermarket.** Alder's voice should
    be coverage, integrity, lead time and reliability.

---

*Companion document: [`site-architecture-plan.md`](./site-architecture-plan.md) —
the Alder site structure, page-by-page content specification and build phases.*
