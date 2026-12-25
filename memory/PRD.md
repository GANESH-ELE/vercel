# PRD — Sri Ganesh Electricals Digital Showroom

## Business
- Name: **Sri Ganesh Electricals** (renamed from "Sri Ganesh Traders" on user request)
- Location: Mangaluru, Karnataka. Sells electricals, plumbing, sanitaryware, hardware, paints, tanks, tools.
- Business name/contact live in `lib/config.js` (env-overridable via NEXT_PUBLIC_BUSINESS_NAME etc.)

## Product
Amazon-inspired, catalog-only product discovery site (NO cart, checkout or prices).
- Search-first header, department/category nav, responsive grids, sidebar + mobile filters
- Product detail: gallery, specs, related products, availability badge
- Enquiry: WhatsApp deep links (wa.me) + Request Quote / Contact forms

## Tech
Next.js 15 App Router (JavaScript), Tailwind, shadcn/ui, yarn. Mock data in `lib/data.js`
(16 products, 10 categories, 9 brands) — structured for Sanity swap.

## Status
- MVP complete (13 routes). User verification pending; automated frontend test was paused by user.
- 2025-06: Business renamed to Sri Ganesh Electricals (done).

## Approved next phase (user decisions)
1. Sanity CMS, embedded Studio at `/studio`; schemas product/category/brand/enquiry; seed mock data into Sanity;
   read via GROQ with fallback to mock data when env not set.
2. Enquiries: save to Sanity **and** append to Google Sheet (tab `Enquiries`, headers
   Date|Name|Phone|Email|Product|Quantity|Message|Source). No email notifications. Keep WhatsApp redirect.
3. Vercel deploy via GitHub ("Save to GitHub" button); write DEPLOY.md + CMS-GUIDE.md (how to add items in Sanity).

## Done (2025-06, this session)
- NOTE: CMS folder renamed sanity/ -> cms/ (avoid baseUrl collision with `sanity` package); sanity.cli.js added; `npx sanity schema validate` = 0 errors
- Sanity CMS integrated (schemas product/category/brand/enquiry, Studio at /studio, structure.js sidebar, lib/catalog.js async layer w/ demo fallback, seed script `yarn seed:sanity`)
- POST /api/enquiries -> Sanity + Google Sheets + Mongo backup; EnquiryForm wired (WhatsApp opens first, then saves)
- DEPLOY.md, CMS-GUIDE.md, README updated; .env.example extended
- Production build verified; dev heap raised to 1400MB (Studio bundle)
- Zip for independent hosting: /app/sri-ganesh-electricals-website.zip (excludes node_modules/.next/.git/.env)
- googleapis pinned to 148.0.0 (Node 20 compat)
- Automated frontend tests (deep_testing_frontend) run on desktop + mobile: ALL 11 scenarios PASSED

## Sanity CONNECTED (2025-06)
- Project ID 67e0wbk7, dataset production; token in /app/.env (SANITY_WRITE_TOKEN). Seeded: 16 products, 10 categories, 9 brands, 19 images, related links (seed is 2-pass for reference integrity).
- Verified: site reads from Sanity (cdn.sanity.io images), POST /api/enquiries -> Sanity enquiry doc saved, /studio renders real Studio login.
- Google Sheets: USER CHOSE TO SKIP (code remains optional/skipped). User has not yet logged in to /studio.

## Credentials needed (pending from user)
- Sanity: NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET, SANITY_WRITE_TOKEN
- Google: GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, GOOGLE_SHEETS_ID, GOOGLE_SHEETS_RANGE

## Package pins (React-18 compatible, from playbook)
next-sanity@9.8.40 sanity@3.68.3 styled-components@6.1.13 @sanity/client@6.27.2 @sanity/image-url@1.2.0 googleapis

## Vercel build fix (2025-06)
- Vercel used npm (yarn.lock was never committed) -> ERESOLVE: next-sanity@9.8.40 peer needs sanity ^3.71.1.
- Fixed: sanity -> 3.71.2; pinned @portabletext/editor 1.26.3 via BOTH `resolutions` (yarn) and `overrides` (npm) because newer 1.x removed exports sanity 3.71 imports.
- Added .yarnrc (--ignore-engines; sandbox Node 20 vs sub-dep wanting Node 22; Vercel Node 22 fine) and committed-ready package-lock.json + yarn.lock.
- Verified: `npm install --package-lock-only` resolves; `yarn build` passes; site + /studio OK.

## Phase: Rebrand palette + dark mode (2025-07)
- Palette: white base, #F3F4F6 grey sections/cards, blue accent #2563EB / #1D4ED8 (`primary`, `primary-dark` tokens in globals.css + tailwind).
- Dark mode: next-themes (class), default LIGHT, toggle in header (components/ThemeToggle.jsx), persisted in localStorage key `sge-theme`.
- Header: top strip with full address + WhatsApp +91 76193 73606 (wa.me/917619373606); header search hidden on home (hero has large search).
- Home: hero with large centred search + category quick-links + WhatsApp enquiry button; category grid; Featured products GRID only (New/Popular/Bathroom rows removed from home); brands; why-us; contact CTA.
- WhatsApp buttons kept green. Footer/Contact/About show full address + WhatsApp.
- `npm run build` passes (exit 0). Zip refreshed: /app/sri-ganesh-electricals-website.zip

## Phase: Filters, product detail, global search, compare (2025-07)
- Category pages: Amazon-style sidebar (Category list w/ "All" -> navigates; Brand single-select w/ "All" + counts; Availability), sort toolbar, filter chips, ?brand= URL sync. Grid 2/3/4 cols.
- Product page: gallery (arrows, counter, fullscreen dialog), About this item, Technical Details + Additional Information tables, Applications, About the Brand, WhatsApp pre-filled (name, brand, SKU, code, page link if NEXT_PUBLIC_SITE_URL/BASE_URL set), Add to Compare.
- `applications` field: lib/data.js APPLICATIONS map, Sanity schema + GROQ + seed; catalog falls back to demo list by slug.
- Search: tokenized AND match across name/brand/category/SKU/tags/specs/applications/description, relevance ranking (lib/data.js scoreProduct). GET /api/search?q= powers live suggestions in header/hero SearchBar. /search uses CatalogExplorer facets.
- Compare: lib/compare.js (localStorage `sge-compare`, max 4), CompareCheckbox on cards + product page, CompareTray bottom bar, header Compare link w/ count, /compare page (picker, side-by-side table, highlight/only differences, share link ?p=a,b, WhatsApp enquire all).
- `npm run build` exit 0 (50 pages). Zip refreshed.
