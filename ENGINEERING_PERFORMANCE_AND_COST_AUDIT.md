# ENGINEERING PERFORMANCE AND COST AUDIT

**Repository:** `mbros-veneers-website` (`c:\Projects\mbros-veneers-website`)  
**Audit Date:** December 17, 2026  
**Engagement Type:** Report-Only Technical, Performance, Infrastructure & Cloud FinOps Audit  
**Scope:** Complete static and build-level inspection of all source code, configuration, assets, dependencies, and deployment artifacts in `mbros-veneers-website`. External systems (MONE Cloud Run API, database, Cloudflare dashboard settings, and live R2 bucket objects) are documented strictly at their observed integration boundaries and marked **Unmeasured / Out-of-Repo** where source code or live telemetry is absent.

---

## 1. Executive Summary

`mbros-veneers-website` is a **pure client-side React 19 + TypeScript + Vite 6 + Tailwind CSS v4 Single-Page Application (SPA)** hosted on **Cloudflare Pages** (`mbrosveneers.com`). It serves marketing pages, a live veneer catalogue backed by an external **MONE CMS API** on Google Cloud Run (`asia-south1`, scale-to-zero), Design Partner shared boards (`/shared/:token`), and lead-capture forms protected by Cloudflare Turnstile and duplicated via EmailJS.

### Key Findings at a Glance

1. **Unconditional Cloud Run Cold-Start Wake-Up on Every Page Load (`P1`):** `src/main.tsx` calls `fetchCatalogCategories()` at module top level before React mounts—even on `/privacy`, `/terms`, `/support`, `/account-deletion`, `/shared/:token`, or immediate homepage bounces. Because the Cloud Run backend scales to zero, every uncached visitor triggers a container cold boot and DB read, and `localStorage` caching has no TTL to suppress repeat network fetches on reload.
2. **Client-Side EmailJS Duplication & Turnstile Bypass (`P0`):** Every lead form (`EnquiryDialog`, `AppointmentDialog`, `ContactSection`) submits sequentially to `POST /public/leads` **and** `@emailjs/browser` (`service_cgxlu6r`, public key `NPtOCVI7yLpyBNURh`). Exposing EmailJS IDs in client JS allows anyone to bypass Turnstile and exhaust the 200-email/month free tier (forcing paid \$9–\$42/mo upgrades), doubles submission latency, and causes partial-failure / duplicate-CRM-lead bugs.
3. **Broken Code Splitting — 100% of JS Chunks Preloaded Upfront (`P1`):** Although `vite.config.ts` splits `motion`, `emailjs`, `ui`, `forms`, `react`, `react-dom`, and `vendor`, `src/App.tsx` statically imports every page (`Catalogue`, `VeneerCategoryPage`, `SharedProjectPage`, `LegalPages`) and dialog (`EnquiryDialog`, `AppointmentDialog`). Consequently, `dist/index.html` emits `<link rel="modulepreload">` for all 8 chunks, forcing every homepage visitor to download **629.94 KiB raw (195.46 KiB gzip)** of JS upfront.
4. **1.25 MiB of Oversized Bundled Fallback WebPs + Unoptimized `.r2.dev` Assets (`P1`):** Twelve `800×800` fallback category WebPs (`53.90–153.13 KiB` each, **1,253.24 KiB** total) are bundled into `dist/assets/` without `-thumb` variants, while 17 core images (logo, hero slides, showroom gallery, palette photos) are served from the rate-limited `pub-7357fd3d80834c06ae56c110336d6783.r2.dev` dev URL instead of the custom domain `assets.mbrosveneers.com`. Worse, `src/Catalogue.tsx` downloads a full-res external R2 JPEG just to render it at **2% opacity** (`opacity-[0.02]`).
5. **Broken Infinite Animation CPU Drain & UI/SEO Defects (`P1`/`P2`):** `ShowroomGallery` (`src/App.tsx:986-1008`) declares `sectionRef` with a comment to pause off-screen animation, but never attaches an `IntersectionObserver`—running an infinite 60fps Framer Motion marquee continuously. `Navbar` hides both desktop links (`lg:flex`) and mobile menu (`md:hidden`) at tablet widths (`768px–1023px`), the Footer newsletter input/button has no handler, `src/index.css` loads duplicate `:root` blocks plus unused Google Fonts `Inter` alongside self-hosted `Geist Variable` (57.03 KiB), and `TurnstileWidget` never resets spent single-use tokens on retry.
6. **Dependency Bloat & Supply-Chain Exposure (`P1`):** Build/CLI packages (`shadcn`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `dotenv`, `tw-animate-css`) sit in `dependencies` rather than `devDependencies`, inflating production installs to **412 packages** and **27 npm audit vulnerabilities (3 critical, 13 high, 9 moderate, 2 low)**. Six unused `components/ui/*` files (including `calendar.tsx` + `react-day-picker`) bloat compiled CSS (`101.01 KiB` raw) with unused `.rdp-*` rules.

### Optimization Classification Summary

| Category | Top Initiatives | Expected Impact |
|---|---|---|
| **Immediate Savings** | Remove client-side EmailJS (handle notifications in `POST /public/leads`); gate `fetchCatalogCategories()` by route + `localStorage` TTL / R2 static JSON; drop Google News `publisher.js` & unused `Inter` Google Font | Eliminates EmailJS paid tier risk (\$0–\$42/mo), reduces Cloud Run cold-start invocations by ~50–80% on non-catalogue/repeat visits |
| **Performance Improvements** | `React.lazy` route/modal splitting; fix `ShowroomGallery` viewport pause; remove `opacity-[0.02]` R2 background JPEG; optimize bundled category WebPs (`800×800` → `360×360`); deduplicate `src/index.css` & remove unused `components/ui/*`; remove `no-store` from `_headers` for bfcache | Cuts initial JS by ~45–55%, CSS by ~30–40%, homepage image payload by >600 KiB, restores bfcache, improves LCP & INP |
| **Future Scalability** | Migrate all 17 `.r2.dev` assets to custom domain `assets.mbrosveneers.com` with WebP `-thumb` & `srcSet`; add `AbortSignal.timeout()` to API calls; clean `dependencies` vs `devDependencies`; add Turnstile reset & CSP | Prevents `.r2.dev` 429 throttling at traffic spikes, eliminates Cloud Run origin pressure via CDN edge caching, prevents hung clients |

---

## 2. Complete Architecture Overview

`mbros-veneers-website` is a static frontend SPA with zero server-side runtime in this repository. All dynamic catalogue reads and lead mutations cross the browser boundary to external managed services.

```mermaid
flowchart LR
  User["Visitor Browser"] -->|"HTTPS GET /*"| CFPages["Cloudflare Pages<br/>(dist/ + _headers + _redirects)"]
  CFPages -->|"Static HTML/JS/CSS/12 WebPs"| User

  User -->|"GET /public/catalog/*<br/>GET /public/project-share/:token<br/>POST /public/leads"| CloudRun["External: MONE API<br/>(Google Cloud Run asia-south1<br/>Scale-to-Zero)"]
  CloudRun -->|"Verify token"| TurnstileAPI["Cloudflare Turnstile<br/>Siteverify"]
  CloudRun -->|"SQL / Storage (Out-of-Repo)"| ExtDB["External: MONE DB & CRM"]

  User -->|"17 raw JPG/PNG/JPEG assets"| R2Dev["Cloudflare R2 Dev URL<br/>pub-...r2.dev"]
  User -->|"CMS .webp & -thumb.webp"| R2Custom["Cloudflare R2 Custom Domain<br/>assets.mbrosveneers.com"]
  User -->|"POST /api/v1.0/email/send<br/>(Duplicate on form submit)"| EmailJS["EmailJS SaaS"]
  User -->|"Widget JS"| TurnstileJS["Cloudflare Turnstile JS"]
  User -->|"Fonts / Analytics / SwG"| GoogleCDNs["Google Fonts, GA4, News publisher.js"]
  User -->|"Hero Slide 1"| Unsplash["Unsplash CDN"]
```

### Observed Architectural Characteristics
- **Routing:** Custom `window.history.pushState` + `popstate` router in `src/App.tsx:1431-1529`, paired with `public/_redirects` (`/* /index.html 200`) for Cloudflare Pages SPA fallback.
- **Data Persistence (Client):** `window.localStorage` stores two keys:
  1. `mbros.catalog.categories.v1` (`src/catalog/api.ts:58`) — indefinite stale-while-revalidate category seed without expiry timestamp.
  2. `mbros_attribution_v2` (`src/attribution.ts:18`) — first-touch UTM/referrer attribution, persisted until cleared.
- **Out-of-Repo Systems (Not Present Here):** MONE API backend (`mbros-api-25150386328.asia-south1.run.app`), database/ORM, Firebase Auth/Push, and Meta Graph/WhatsApp APIs referenced in `src/LegalPages.tsx:167-176` are outside `c:\Projects\mbros-veneers-website`.

---

## 3. Repository and Module Inventory

Every tracked/non-ignored source and configuration file in `c:\Projects\mbros-veneers-website` was inspected. Excluded directories: `node_modules/` (installed packages), `.git/` (VCS metadata), `.wrangler/tmp/` (local Wrangler temp state), and `dist/` (build artifacts, separately measured in Section 16).

| Path | Purpose / Responsibility | Key Exports / Symbols | Status / Notes |
|---|---|---|---|
| `index.html` | HTML shell, preconnects, preloads, Google Fonts, JSON-LD, Google News script | Static `<head>` & `#root` | Active; contains 6 preconnects & `publisher.js` |
| `vite.config.ts` | Vite 6 build, `manualChunks`, `@` alias, `GEMINI_API_KEY` define | `defineConfig` | Active; `GEMINI_API_KEY` define is unused template remnant |
| `package.json` | Manifest (`"name": "react-example"`) & scripts | `dev`, `build`, `preview`, `clean`, `lint` | Misplaced dev/CLI deps in `dependencies` |
| `tsconfig.json` | TS 5.8 config (`ES2022`, `noEmit: true`, `allowJs: true`) | — | Active; `strict` mode is NOT enabled |
| `.env` / `.env.example` | Build-time env vars (`VITE_API_URL`, `VITE_TURNSTILE_SITE_KEY`, `VITE_GA_MEASUREMENT_ID`) | — | `.env` has `VITE_GA_MEASUREMENT_ID=""` (disabled) |
| `public/_headers` | Cloudflare Pages cache & security headers | — | `no-store` breaks bfcache; `/logo*` unused |
| `public/_redirects` | SPA fallback rewrite (`/* /index.html 200`) | — | Active |
| `public/robots.txt` | Crawler allow/disallow + AI bot blocks | — | Active; `Crawl-delay` ignored by Googlebot |
| `public/sitemap.xml` | Static XML sitemap (9 URLs) | — | Lists `/veneers/burl`, `/teak`, `/oak` absent from seed |
| `src/main.tsx` | React root mount + eager `fetchCatalogCategories()` | `createRoot` | Triggers API cold start on all routes |
| `src/App.tsx` | Router, `Navbar`, `AppointmentDialog`, `Hero`, `VeneerTypes`, `Offers`, `Showroom`, `ShowroomGallery`, `CuratedPalettes`, `ContactSection`, `Footer` | `App` (1,531 lines) | Monolithic; static imports defeat code splitting |
| `src/Catalogue.tsx` | `/catalogue` view, category filtering, lightbox modal | `Catalogue`, `toCatalogueItem`, `formatSellingPrice` | Downloads full-res images; `opacity-[0.02]` bg JPEG |
| `src/VeneerCategoryPage.tsx` | `/veneers/:slug` landing page & stock grid | `VeneerCategoryPage` | Downloads full-res grid images; `key={i}` |
| `src/SharedProjectPage.tsx` | `/shared/:token` partner board + lead form | `SharedProjectPage`, `EnquiryForm` | `noindex` meta not cleaned up on back nav |
| `src/LegalPages.tsx` | `/privacy`, `/account-deletion`, `/terms`, `/support` | 4 page components | Active |
| `src/catalog/api.ts` | Fetch client for MONE `/public/*` endpoints + `localStorage` cache | `fetchCatalogCategories`, `fetchCatalogProducts`, `fetchProjectShare`, `submitPublicLead`, `submitSharedProjectEnquiry` | No `AbortSignal` timeouts; no cache TTL |
| `src/catalog/defaultCategories.ts` | Seeded 14-category snapshot | `DEFAULT_CATALOG_CATEGORIES` | Active |
| `src/catalog/categoryFallbackImages.ts` | Eager Vite glob over 12 `.webp` category assets | `resolveCategoryImage` | Bundles 1,253 KiB of `800×800` WebPs |
| `src/catalog/imageUrl.ts` | `-thumb` URL rewriter for `assets.mbrosveneers.com` | `thumbnailUrlFor` | Ignores `.r2.dev` and bundled `/assets/*.webp` |
| `src/assets/categories/*.webp` | 12 bundled `800×800` category WebP images | — | Oversized for 6-column thumbnail grid |
| `src/content/siteSettings.ts` | Static showroom phone, address, geo, hours | `SITE_SETTINGS` | Active |
| `src/content/seo.ts` | Runtime `document.title`, canonical, OG & `LocalBusiness` JSON-LD | `applySiteStructuredData`, `applyCategorySeo` | `applyHomeSeo` referenced in `index.html` is absent |
| `src/analytics.ts` | Conditional GA4 `gtag.js` loader & event tracking | `initAnalytics`, `trackPageView`, `trackEvent` | Skips cleanly when `VITE_GA_MEASUREMENT_ID` empty |
| `src/attribution.ts` | First-touch campaign attribution (`localStorage`) | `captureAttribution`, `getAttribution` | Well-documented campaign upgrade logic |
| `src/turnstile.ts` | Reads `VITE_TURNSTILE_SITE_KEY` | `TURNSTILE_SITE_KEY` | Active |
| `src/index.css` | Tailwind v4 styles + `@fontsource-variable/geist` + shadcn theme | — | Conflicting duplicate `:root` / `@theme` blocks |
| `components/TurnstileWidget.tsx` | Explicit Turnstile script loader & widget wrapper | `TurnstileWidget` | No reset mechanism for single-use tokens |
| `components/EnquiryDialog.tsx` | Product enquiry modal form | `EnquiryDialog` | Duplicate EmailJS call + missing phone in EmailJS |
| `components/ui/*` (11 files) | Base UI / Radix / shadcn wrappers | `button`, `dialog`, `form`, `input`, `label`, `textarea` (used); `calendar`, `card`, `navigation-menu`, `popover`, `sheet`, `tabs` (**unused**) | 6 dead UI files pollute Tailwind CSS scan |
| `lib/utils.ts` | `clsx` + `tailwind-merge` helper | `cn` | Active |
| `README.md`, `metadata.json`, `components.json` | AI Studio template README, app metadata, shadcn config | — | Leftover template references (`GEMINI_API_KEY`) |

---

## 4. Overall Engineering Quality Assessment

| Dimension | Rating | Summary |
|---|---|---|
| **Architecture & Modularity** | Fair | Clean separation in `src/catalog/`, `src/analytics.ts`, `src/attribution.ts`, and `src/content/`, but `src/App.tsx` is a 1,531-line monolith bundling all routes, modals, and homepage sections statically. |
| **Type Safety** | Fair | `tsc --noEmit` passes (`exit 0`), but `tsconfig.json` lacks `"strict": true`, uses `@ts-ignore` (`src/App.tsx:1379`), and skips runtime schema validation on API responses. |
| **Performance Engineering** | Poor–Fair | Good intent in `vite.config.ts` manual chunks, `thumbnailUrlFor`, and `defaultCategories.ts` seed, but undermined by static imports, broken `ShowroomGallery` viewport pause, full-res grid images, `opacity-[0.02]` bg JPEG, and `no-store` disabling bfcache. |
| **Cost & API Discipline** | Poor | Unconditional `fetchCatalogCategories()` wakes scale-to-zero Cloud Run on every page load; dual `POST /public/leads` + client-side `emailjs.send()` exposes EmailJS quota to Turnstile bypass; `.r2.dev` bypasses custom-domain edge caching. |
| **Security & Reliability** | Fair | Turnstile + server-side verification on `/public/leads` is sound, but spent Turnstile tokens are never reset, `fetch()` lacks timeouts, `public/_headers` lacks CSP, and `dependencies` carry 27 audit advisories due to misplaced CLI tools. |

---

## 5. Frontend Performance Audit

### A. Rendering & Component Architecture
1. **Zero Code Splitting Defeats `vite.config.ts` Chunking (`src/App.tsx:3-7, 24, 50`):**
   - `App.tsx` statically imports `Catalogue`, `VeneerCategoryPage`, `SharedProjectPage`, `LegalPages`, `EnquiryDialog`, `emailjs`, `zod`, `react-hook-form`, and `motion/react`.
   - Vite therefore emits `<link rel="modulepreload">` in `dist/index.html` for every chunk (`index`, `react`, `react-dom`, `vendor`, `ui`, `forms`, `emailjs`, `motion`), loading **629.94 KiB raw (195.46 KiB gzip)** of JS on initial `/` entry.
2. **Continuous Off-Screen Animations (`src/App.tsx:976-1029, 781-788`):**
   - `ShowroomGallery` (`src/App.tsx:986-987`) declares `const sectionRef = React.useRef<HTMLElement>(null);` with comment `// Pause animation when section is out of viewport — saves CPU/battery`, yet **never observes `sectionRef` or pauses `motion.div`**. The infinite marquee (`repeat: Infinity, duration: 40`) runs continuously across 12 DOM image containers regardless of viewport visibility or `prefers-reduced-motion`.
   - `Hero` scroll indicator (`src/App.tsx:781-788`) also animates infinitely (`repeat: Infinity, duration: 2`) even when scrolled out of view.
3. **Hero `HERO_SLIDES` & Clone Array Re-creation (`src/App.tsx:401`):**
   - `const renderedSlides = [...HERO_SLIDES, HERO_SLIDES[0]];` allocates a new array on every `Hero` state change (`activeSlide`, `isInView`, `isInteracting`, `resetTick`), though DOM diffing stays keyed (`${slide.src}-${idx}`).
   - More critically, `Hero` text container uses `<motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1 }}>` (`src/App.tsx:682-685`). On viewports where `<h1>` or the hero paragraph is the LCP candidate, `opacity: 0` during hydration + a 1-second fade-in directly penalizes LCP.
4. **Non-Passive Scroll Listener (`src/App.tsx:89-91`):**
   - `Navbar` calls `window.addEventListener('scroll', handleScroll)` without `{ passive: true }`.
5. **Broken Full-Page Links Instead of SPA Navigation (`src/App.tsx:108, 1098, 1387-1388`):**
   - `Navbar` logo `<a href="/">`, `CuratedPalettes` `<a href="/catalogue">`, and `Footer` Quick Links (`Home`, `Catalogue`, `Showroom`) omit `onClick={(e) => { e.preventDefault(); navigate(...); }}`. Clicking them causes full browser reloads, discarding in-memory JS/API cache and re-triggering Cloud Run wake-up.
6. **Catalogue Re-render Filtering (`src/Catalogue.tsx:279-296`):**
   - Inside `categories.map(...)`, `inventoryItems.filter((item) => item.catalogueCategoryId === category.id).length` runs `O(C × N)` on every render (including when opening/closing the lightbox).

### B. Network Requests & Caching
1. **Unconditional Pre-Mount API Call (`src/main.tsx:10`):**
   - `fetchCatalogCategories().catch(() => {});` fires on **every route**, including `/privacy`, `/terms`, `/support`, `/account-deletion`, and `/shared/:token` where categories are never displayed.
2. **Eager Off-Screen Hero Slides (`src/App.tsx:664`):**
   - `loading={isClone ? "lazy" : "eager"}` eagerly fetches Hero slides 1 and 2 (both unoptimized R2 JPEGs) immediately on initial load alongside LCP Slide 0.
3. **2% Opacity Background JPEG on `/catalogue` (`src/Catalogue.tsx:232`):**
   - Renders `fluted dark colored veneer ... .jpeg` at `opacity-[0.02]` via CSS `bg-[url(...)]`—incurring a full external image download for virtually invisible noise.
4. **Full-Resolution Grid Images Instead of Thumbnails (`src/Catalogue.tsx:101`, `src/VeneerCategoryPage.tsx:214`):**
   - While `VeneerTypes` and `SharedProjectPage` use `thumbnailUrlFor()`, `CatalogueCard` and `VeneerCategoryPage` fetch full up-to-2000px images for every product card in 3-column grids (up to 100 items on `/catalogue`).
5. **Disabled Browser Back/Forward Cache (`public/_headers:4-8`):**
   - `Cache-Control: no-cache, no-store, must-revalidate` on `/` and `/*.html` forces browsers to bypass **bfcache**, re-downloading/re-executing the app on browser Back/Forward navigation.

### C. Bundle, Fonts & CSS Bloat (Measured from `dist/`)
- **Total Build Output (`dist/assets/`):** **2,041.22 KiB raw (1,522.40 KiB gzip)**.
  - **JS:** **629.94 KiB raw (195.46 KiB gzip)** across 8 chunks (all modulepreloaded on `/`).
  - **CSS:** **101.01 KiB raw (15.98 KiB gzip)** (`index-D7sYmJY-.css`), bloated by:
    - Tailwind scanning 6 unused `components/ui/*` files (confirmed: compiled CSS contains `.rdp-*` rules from unused `calendar.tsx`).
    - `@import "tw-animate-css";` (`src/index.css:141`).
    - Duplicate/overwritten `:root`, `.dark`, `@theme`, and `@layer base` blocks (`src/index.css:4-124` vs `141-269`).
  - **Fonts:** `index.html:34-39` loads Google Fonts `Cormorant Garamond` (10 weights/styles) **AND** `Inter` (variable 100–900), while `src/index.css:143,149` bundles `@fontsource-variable/geist` (**57.03 KiB** across `latin`, `latin-ext`, `cyrillic` `.woff2`) and sets `--font-sans: 'Geist Variable', sans-serif;`—making `Inter` dead network traffic and shipping Cyrillic/Latin-ext subsets for an English-only site.
  - **Bundled WebP Images:** **1,253.24 KiB** across 12 `800×800` files in `src/assets/categories/*.webp` (`53.90 KiB` to `153.13 KiB` each).

### D. Core Web Vitals Assessment
- **FCP / LCP (Theoretical — Unmeasured via Lighthouse):** Preloading Unsplash Hero Slide 0 (`imagesrcset` 768w/1280w/2064w, `fetchPriority="high"`) and async font loading (`rel="preload"` + `display=swap`) are strong foundations, **but** 6 competing `<link rel="preconnect">` hints, 8 preloaded JS chunks (`195.46 KiB` gzip), eager loading of Hero Slides 1–2, and `<motion.div initial={{ opacity: 0 }} transition={{ duration: 1 }}>` on the hero `<h1>` delay LCP text/image readiness.
- **INP:** `124.88 KiB` raw `motion` parsing on main thread + continuous `ShowroomGallery` animation + `O(C × N)` render filtering in `Catalogue`.
- **CLS:** `ShowroomGallery` (`App.tsx:1014`) and `CuratedPalettes` (`App.tsx:1115`) images omit `width`/`height` HTML attributes (mitigated by `aspect-[4/3]` wrappers, but explicit intrinsic attributes remain best practice).

---

## 6. Backend Performance Audit

**Repository Boundary Note:** The MONE backend (`VITE_API_URL` = `https://mbros-api-25150386328.asia-south1.run.app` in `dist/index.html:16`) is hosted in a separate repository on **Google Cloud Run (`asia-south1`)** and is **not present** in `c:\Projects\mbros-veneers-website`. Therefore, backend controller logic, middleware, serialization, and server-side CPU/memory complexity are **Out-of-Repo / Unmeasured**.

What **can** be audited with 100% certainty is how this frontend drives backend load, concurrency, and cold starts:
1. **Forced Cold Starts on Non-API Routes (`src/main.tsx:10`):** Every load of `/privacy`, `/terms`, `/support`, `/account-deletion`, or `/shared/:token` still invokes `GET /public/catalog/categories`, waking a scale-to-zero Cloud Run instance needlessly.
2. **Duplicate Endpoint Call Pattern (`src/Catalogue.tsx` vs `src/VeneerCategoryPage.tsx`):**
   - `Catalogue` calls `GET /public/catalog/products` (unfiltered, capped at 100 per comment on line 192).
   - Navigating to `/veneers/:slug` calls `GET /public/catalog/products?category=<slug>` separately, even if the full unfiltered product list is already cached in `api.ts`'s `cache` Map!
3. **No Request Timeouts (`src/catalog/api.ts:49, 137, 163, 196`):** None of the `fetch` calls use `AbortSignal.timeout()`, leaving UI spinners stuck indefinitely if Cloud Run stalls or times out.
4. **Sequential Lead Submission (`EnquiryDialog.tsx:83-103`, `App.tsx:219-241, 1160-1180`):** Clients wait sequentially for `POST /public/leads` (including Turnstile siteverify + Cloud Run cold start) and then `emailjs.send()`.

---

## 7. API Efficiency Audit

Every external HTTP API endpoint invoked by `mbros-veneers-website` is documented below:

| Endpoint / Integration | Purpose | Trigger & Execution Flow | Response / Payload | Complexity & Bottlenecks | Caching / Optimization |
|---|---|---|---|---|---|
| `GET ${VITE_API_URL}/public/catalog/categories` | Fetch live veneer categories & stock counts | `src/main.tsx:10` (pre-mount on ALL routes), `VeneerTypes` (`App.tsx:803`), `Catalogue.tsx:208`, `VeneerCategoryPage.tsx:52`. Deduped in-memory per tab via `cache` Map (`api.ts:43`). | JSON `{ categories: CatalogCategory[] }` (~14 items, ~3–5 KB est.) | Client `normalizeCategories` is $O(C)$, $C \approx 14$. **Bottleneck:** Wakes Cloud Run cold start on every page reload/route. | Serve static JSON on `assets.mbrosveneers.com` (CDN/R2) updated on CMS publish, OR add `localStorage` TTL (e.g. 15 min) + skip on `/shared/*` & legal routes. |
| `GET ${VITE_API_URL}/public/catalog/products` | Fetch all published showroom lots (cap 100) | `Catalogue.tsx:193` on mount. Deduped per tab in `api.ts:43`. | JSON `{ products: CatalogProduct[] }` (up to 100 items) | Client mapping `toCatalogueItem` is $O(N \cdot I)$ where $I$ = images/item; filter buttons in JSX run $O(C \cdot N)$ per render. | Precompute category count `Map` once in $O(N)$; reuse cached unfiltered list for `/veneers/:slug` when already loaded; add `AbortSignal.timeout(10000)`. |
| `GET ${VITE_API_URL}/public/catalog/products?category=:slug` | Fetch lots for single category page | `VeneerCategoryPage.tsx:62` on mount / `slug` change. | JSON `{ products: CatalogProduct[] }` | $O(N)$ mapping. Redundant if full product list is already cached in `api.ts`. | Fall back to filtering cached `/public/catalog/products` if already resolved; add `localStorage` SWR or CDN `Cache-Control`. |
| `GET ${VITE_API_URL}/public/project-share/:token` | Load Design Partner curated board | `SharedProjectPage.tsx:60` (`api.ts:135`, intentionally bypasses `cache` Map so revocations take effect immediately). | JSON `SharedProject` (`project`, `partner`, `seller`, `items[]`) | $O(K)$ items. **Good:** Bypasses cache intentionally for revocation freshness. | Keep uncached (`no-store`/fresh), add `AbortSignal.timeout(10000)` + retry button on error. |
| `POST ${VITE_API_URL}/public/leads` | Create CRM lead + server-side Turnstile verification | `EnquiryDialog.tsx:83`, `AppointmentDialog` (`App.tsx:219`), `ContactSection` (`App.tsx:1160`), `SharedProjectPage.tsx:246`. | JSON `{ name, phone, email?, projectName?, message, shareToken?, botToken, utm*, landingPage, referrerHost }` → `2xx` | Single-use `botToken` verified once server-side. **Bug:** Failed subsequent call leaves spent token active. | Reset Turnstile widget after every submission attempt; add `AbortSignal.timeout(15000)`; send CRM email notification server-side. |
| `POST api.emailjs.com/api/v1.0/email/send` (`@emailjs/browser`) | Send email alert after `POST /public/leads` | `EnquiryDialog.tsx:93`, `AppointmentDialog` (`App.tsx:231`), `ContactSection` (`App.tsx:1170`). | `{ name, email, subject/phone/preferred_date, message }` | **Redundant & risky:** Doubles submit latency; partial failure leaves CRM lead created while showing error to user; omits `phone` on Enquiry/Contact templates. | **Eliminate completely.** Trigger transactional email server-side inside `POST /public/leads`. |

---

## 8. External API and AI Cost Audit

### Inventory of All Third-Party Services & APIs
1. **AI / LLM APIs:** **None used at runtime.** Note: `vite.config.ts:12` (`'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || "")`), `.env.example:1-4`, and `README.md:18` contain leftover AI Studio template scaffolding for Gemini API. Currently `.env` does not define `GEMINI_API_KEY` and no source file calls Gemini, so **AI token cost = \$0.00/mo** (and `vite.config.ts:12` should be removed so a future `.env` key is never accidentally bundled into client JS!).
2. **EmailJS (`@emailjs/browser` v4.4.1):** Client-side email API (`service_cgxlu6r`, `NPtOCVI7yLpyBNURh`).
   - **Pricing Assumption (EmailJS published tiers, Dec 2026):** Free = 200 emails/mo; Personal = \$9/mo (1,000/mo); Professional = \$15/mo (5,000/mo).
   - **Call Frequency:** 1 call per form submission (`EnquiryDialog`, `AppointmentDialog`, `ContactSection`) + **unbounded risk** from unauthenticated abuse because credentials are public and bypass Turnstile.
3. **MONE Backend API (Google Cloud Run `asia-south1`, scale-to-zero):**
   - **Call Frequency:** Currently **1 API call per page load** (even non-catalogue routes!) + 1 call per `/catalogue` or `/veneers/:slug` + 1 per `/shared/:token` + 1 per lead submission.
   - **Cost Driver:** Cloud Run vCPU-seconds / GiB-seconds + cold-start latency + downstream DB wake-ups. Cloud Run free tier includes 180,000 vCPU-seconds, 360,000 GiB-seconds, and 2M requests/month per billing account; beyond free tier or with `min-instances > 0`, cold starts and continuous DB connections dominate cost.
4. **Cloudflare R2 (`pub-7357fd3d80834c06ae56c110336d6783.r2.dev` + `assets.mbrosveneers.com`):**
   - **Call Frequency:** Up to ~17 requests on homepage load from `.r2.dev` (logo, 2 hero slides, 1 offers bg, 1 showroom exterior, 6–12 gallery images, 4 palette images) + 2+ category images from `assets.mbrosveneers.com`.
   - **Pricing Assumption (Cloudflare R2):** \$0 egress; 10 GB/mo free storage; 10M Class B (GET) reads/mo free, then \$0.36/million Class B operations.
   - **Cost/Reliability Risk:** `.r2.dev` lacks custom-domain Cloudflare Edge Cache Rules and is rate-limited in production. Moving `.r2.dev` assets to `assets.mbrosveneers.com` with `Cache-Control: public, max-age=31536000` makes repeat R2 Class B reads ~0.
5. **Cloudflare Pages:** Unlimited bandwidth on Free/Pro plans; 500 builds/month on Free (\$0/mo).
6. **Cloudflare Turnstile:** Free for up to 10 widgets / standard usage (\$0/mo).
7. **Google Analytics 4 (`gtag.js`):** Free (\$0/mo); currently disabled in `.env` (`VITE_GA_MEASUREMENT_ID=""`).
8. **Google Fonts, Google News `publisher.js`, Unsplash CDN:** \$0/mo direct billing; adds third-party network/CPU overhead (`publisher.js` & `Inter` are unnecessary).

### Estimated External Call Volumes & Monthly Cost Projections

*Assumptions (explicitly marked as estimates, as live traffic telemetry is not in this repo):*
- Average visitor views 2.5 pages/session; 1.5 sessions/active user/day when active, or 30 page loads/month for casual browsers.
- Lead conversion rate = 3% of active sessions submit a form.
- Each homepage visit triggers 15 R2 requests (`.r2.dev` + `assets.mbrosveneers.com`), and `/catalogue` triggers up to 100 product image fetches.

| Paid / Metered Service | Current Calls / User Action | Est. Calls / 1,000 DAU / Mo (30k sessions, 75k pageviews) | Est. Current Monthly Cost | Recommended Optimization | Optimized Monthly Cost |
|---|---|---|---|---|---|
| **EmailJS** | 1 per enquiry/appointment/contact | ~900 legitimate + **unbounded spam risk** (no Turnstile gate) | **\$0–\$9/mo** (risks >200 free cap or abuse spike) | Remove `@emailjs/browser`; send staff notification server-side in `POST /public/leads` | **\$0/mo** (100% eliminated) |
| **MONE Cloud Run API** | 1 `/categories` on **every** page load + 1 `/products` on catalogue | ~75,000–105,000 requests/mo (frequent cold starts on low traffic) | **\$0** (within GCP free tier at low traffic) to **\$15–\$40+/mo** if `min-instances=1` or DB scales | Route-gate `/categories`, add 15m `localStorage` TTL or static JSON on `assets.mbrosveneers.com`, reuse cached `/products` | **~70–85% fewer** origin API calls (~15k–25k/mo) |
| **Cloudflare R2 (`.r2.dev` + `assets`)** | 15–100 image GETs per session | ~1.5M–3.0M image GETs/mo | **\$0** (<10M Class B free tier; **high risk of `.r2.dev` rate limits**) | Migrate all 17 `.r2.dev` files to `assets.mbrosveneers.com` + WebP `-thumb` + CDN caching | **\$0/mo** & >95% edge cache hit ratio |
| **AI / LLM (Gemini)** | 0 calls (unused `vite.config.ts` define) | 0 | **\$0/mo** | Remove `GEMINI_API_KEY` define from `vite.config.ts:12` | **\$0/mo** |

---

## 9. Database Optimization Audit

**Repository Boundary Note:** `mbros-veneers-website` contains **no database schemas, migrations, ORM models, SQL queries, or connection pools**. All database infrastructure resides in the external MONE backend repository.

However, frontend contract inspection (`src/catalog/api.ts`, `src/attribution.ts`, `src/LegalPages.tsx`) reveals critical DB-facing access patterns that MUST be verified in the MONE backend audit:
1. **Unindexed / Frequent `GET /public/catalog/categories` Read:** Triggered on every single frontend route mount (`src/main.tsx:10`), likely executing `COUNT(*)` / `GROUP BY` across inventory lots per category if not cached in Redis/memory/R2.
2. **Phone-Based Lead Deduplication (`src/catalog/api.ts:144-146`):** Comments explicitly note `"the CRM dedupes contacts on phone everywhere"`. Ensure `contacts.phone` (normalized E.164) has a `UNIQUE` index in the MONE DB and `POST /public/leads` handles concurrent duplicate submissions atomically (`ON CONFLICT`) rather than check-then-insert.
3. **Attribution Column Persistence (`src/attribution.ts:4-5`):** `POST /public/leads` maps `utmSource`, `utmMedium`, `utmCampaign`, `utmContent`, `utmTerm`, `landingPage`, `referrerHost` to flat columns on `leads`. Verify length limits and sanitization on these client-supplied strings.
4. **No Pagination on `GET /public/catalog/products` (`src/Catalogue.tsx:192`):** Currently capped at 100 server-side (`// the list is capped at 100`). If showroom inventory grows beyond 100 published lots, cursor pagination or category-split fetching will be required.

---

## 10. Memory and CPU Optimization Audit

### Client-Side Memory & CPU Findings
1. **Unbounded Animation Loop in `ShowroomGallery` (`src/App.tsx:999-1008`):**
   - `motion.div` animates `x: ["0%", "-50%"]` infinitely with `willChange: 'transform'` over 12 full-resolution image elements (`[...images, ...images]`).
   - Keeping `will-change: transform` permanently active forces a dedicated GPU compositor layer across the entire scrolling strip (up to `12 × 600px = 7,200px` wide on desktop) even when off-screen—wasting GPU memory and mobile battery.
2. **Up to 100 Full-Resolution Decoded Images in `/catalogue` (`src/Catalogue.tsx:98-107`):**
   - `CatalogueCard` loads full up-to-2000px WebPs instead of `-thumb.webp` siblings. Decoding 50–100 `2000×2000` images in mobile Safari/Chrome allocates significant bitmap RAM (~16 MB decoded RGBA per 2000×2000 image if active in memory) compared to ~0.6 MB for a `400×400` thumbnail.
3. **Upfront JS Parsing & Compilation (`dist/index.html`):**
   - Modulepreloading all **629.94 KiB** of JS (including `zod`, `react-hook-form`, `motion`, `@emailjs/browser`, and all 4 non-home pages) consumes main-thread CPU during initial page load on low-end mobile devices.
4. **Unnecessary Re-renders & `O(C × N)` Work (`src/Catalogue.tsx:279-296`):**
   - Re-filtering `inventoryItems` inside `categories.map` on every state update (lightbox open/close, active thumbnail switch) creates 14 temporary arrays per render.
5. **In-Memory Promise Cache (`src/catalog/api.ts:43`):**
   - `cache = new Map<string, Promise<unknown>>()` is bounded to at most 15–20 distinct category/product paths in practice (low leak risk), and properly deletes rejected promises (`pending.catch(() => cache.delete(path))`).

---

## 11. Storage and Network Optimization Audit

### Measured Asset & Transfer Footprint
- **Bundled Static Assets (`dist/assets/`):**
  - 12 category fallback WebPs: **1,253.24 KiB** (all `800×800` px; average **104.44 KiB** per image, max **156,800 bytes** for `exterior-wall-cladding.webp`). Rendered in `VeneerTypes` (`src/App.tsx:834`) inside a 6-column grid (`~180×180px` on desktop, `~160×160px` on mobile)—**~4×–5× larger pixel count than displayed**! Resizing to `400×400` WebP (q=78–80) would reduce them by an estimated **65–75%** (~350 KiB total instead of 1,253 KiB).
  - Self-hosted Geist Variable `.woff2`: **57.03 KiB** (`latin` 27.73 KiB, `latin-ext` 14.95 KiB, `cyrillic` 14.35 KiB). Removing unused `cyrillic` & `latin-ext` (or standardizing cleanly on either Geist or Google Fonts `Inter`, not both) saves **29.30 KiB** of font files plus eliminating the external Google Fonts `Inter` request entirely.
- **External R2 Network Waste (`src/Catalogue.tsx:232`, `src/App.tsx:352-364, 977-984, 1040, 1078-1083`):**
  - `Catalogue.tsx:232` fetches a full-resolution R2 JPEG solely for an `opacity-[0.02]` background layer.
  - Raw DSLR/phone filenames (`DSC06721.JPG`, `IMG_5678.JPG`, `DSC06641.JPG`, etc.) are served without `-thumb.webp` variants or `srcSet`, and hosted on `pub-...r2.dev` rather than `assets.mbrosveneers.com`. *(Exact remote byte sizes of `.r2.dev` JPEGs/PNGs are unmeasured as live network fetches were avoided per audit rules.)*
- **Network Connection & Compression (`public/_headers`):**
  - `Vary: Accept-Encoding` is set on `/assets/*`; Cloudflare Pages handles Brotli/Gzip compression automatically.
  - `index.html` preconnects to 6 separate origins simultaneously (`r2.dev`, `assets.mbrosveneers.com`, `fonts.googleapis.com`, `fonts.gstatic.com`, `images.unsplash.com`, `mbros-api-...run.app`), diluting early connection prioritization.

---

## 12. Background Jobs and Queue Audit

**Repository Boundary Note:** There are **no server-side background jobs, queues, cron schedules, or workers** in `mbros-veneers-website`.

**Client-Side Timers, Loops & Polling:**
1. **`Hero` Auto-Scroll Interval (`src/App.tsx:556-560`):** `setInterval(..., 5000)` properly pauses on `prefersReducedMotion`, `!isInView` (`IntersectionObserver`), `isTabHidden` (`visibilitychange`), `isInteracting`, hover, and focus, and cleans up on unmount. **Good implementation.**
2. **`Hero` Wrap Timeout (`src/App.tsx:491-493`):** Fallback `150ms` timeout cleaned up on unmount.
3. **`ShowroomGallery` Infinite Animation (`src/App.tsx:999-1008`):** Unconditional infinite loop (`duration: 40`) — **broken pause logic** (`sectionRef` unused).
4. **`Hero` Scroll Indicator (`src/App.tsx:781-788`):** Unconditional infinite bounce loop (`duration: 2`) — ignores `isInView` and `prefers-reduced-motion`.
5. **`TurnstileWidget` Script Polling (`components/TurnstileWidget.tsx:22-26`):** `setTimeout(check, 50)` polls `window.turnstile` when `SCRIPT_ID` already exists in DOM; has **no max-retry cap or unmount cleanup** (if Turnstile script is blocked by an adblocker after DOM insertion, `check` polls every 50ms forever!).

---

## 13. Infrastructure and Deployment Audit

- **Hosting (`public/_headers`, `public/_redirects`):** Deployed on **Cloudflare Pages** (static edge CDN, \$0/mo Free plan sufficient for current/moderate traffic).
- **Backend Origin (`dist/index.html:16`):** `https://mbros-api-25150386328.asia-south1.run.app` (Google Cloud Run, Mumbai `asia-south1`, scale-to-zero).
  - **Over-triggered Cold Starts:** `src/main.tsx:10` wakes this container on every route load, inflating P95 latency for catalog/lead calls and consuming Cloud Run billing time unnecessarily.
- **Object Storage Split-Brain:** Two R2 origins are used (`pub-7357fd3d80834c06ae56c110336d6783.r2.dev` for 17 static site images vs `assets.mbrosveneers.com` for CMS uploads). Consolidating onto `assets.mbrosveneers.com` enables Cloudflare Edge Caching, Cache Rules, and zero `.r2.dev` rate-limiting risk.
- **CI/CD Build Efficiency:** Measured `npx vite build` = **8.85 seconds**. However, `package.json` puts `shadcn` (which pulls `@modelcontextprotocol/sdk`, `ts-morph`, `hono`, `express-rate-limit`), `@tailwindcss/vite`, `@vitejs/plugin-react`, `dotenv`, and `tw-animate-css` into `dependencies`, causing production/CI `npm ci --omit=dev` installs to fetch **412 packages** instead of ~100–130 lightweight runtime packages.

---

## 14. Security and Reliability Audit

| Area | Finding | Risk / Evidence |
|---|---|---|
| **Turnstile Bypass via Exposed EmailJS** | **Confirmed Vulnerability (`P0`)** | `EnquiryDialog.tsx:93-103`, `App.tsx:231-241, 1170-1180` expose `service_cgxlu6r`, `template_5i87ik5`, `template_fppwhse`, and `NPtOCVI7yLpyBNURh` in public JS. Anyone can spam `api.emailjs.com` directly, bypassing Turnstile completely. |
| **Spent Turnstile Token Reuse Bug** | **Confirmed Reliability Bug (`P0`)** | `TurnstileWidget.tsx` lacks a reset API. Because `POST /public/leads` consumes the single-use token, any retry after a partial failure (`emailjs.send` error) or second form submit re-sends a burned token and fails. Also, if `VITE_TURNSTILE_SITE_KEY` is unset, `TurnstileWidget` renders `null` while forms permanently disable Submit (`!turnstileToken`). |
| **Missing Fetch Timeouts** | **Reliability Risk (`P1`)** | `src/catalog/api.ts:49, 137, 163, 196` have no `AbortController` / `AbortSignal.timeout()`. Cloud Run stalls leave `SharedProjectPage` spinning indefinitely and lead buttons stuck on `"Sending..."`. |
| **Dependency Vulnerabilities** | **Confirmed (`P1`)** | `npm audit` reports **27 vulnerabilities (3 critical, 13 high, 9 moderate, 2 low)**. Direct advisories: `vite <=6.4.5` (Critical dev-server RCE/file-read on Windows/network), `zod <4.6.6` (High `GHSA-mrhx-c7xc-m3w5` memory exhaustion), `shadcn <=4.23.0` (High). |
| **Missing CSP & Security Headers** | **Hardening Gap (`P2`)** | `public/_headers` sets `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, but omits `Content-Security-Policy` (allowing arbitrary inline/third-party script execution if XSS occurs) and `Strict-Transport-Security`. |
| **`GEMINI_API_KEY` Define Footgun** | **Secret-Leak Risk (`P2`)** | `vite.config.ts:12` injects `process.env.GEMINI_API_KEY` into client bundle. Currently `.env` does not set it, but following `.env.example` / `README.md` would leak an API key publicly. |
| **SEO `robots` Meta Leak on SPA Back Nav** | **Confirmed Bug (`P2`)** | `SharedProjectPage.tsx:47-56` sets `<meta name="robots" content="noindex, nofollow">` with no `useEffect` cleanup; navigating back to `/` keeps `noindex` in the DOM. |
| **Error Leakage / Unvalidated API JSON** | **Low Risk (`P3`)** | `api.ts` logs minimal errors; `SharedProjectPage`, `EnquiryDialog`, `ContactSection` `console.error(error)` in client browser. API responses are cast with `as` without runtime guards. |

---

## 15. Dependencies and Code Quality Audit

### Dependency Manifest Audit (`package.json`)

**Unused `dependencies` (remove or move):**
- `date-fns` (`^4.1.0`) — **UNUSED** (only needed if `react-day-picker` were used; `calendar.tsx` is unused).
- `react-day-picker` (`^9.14.0`) — only imported by unused `components/ui/calendar.tsx`.
- `dotenv` (`^17.2.3`) — **UNUSED** anywhere in codebase (Vite uses built-in `loadEnv`).
- `@radix-ui/react-label` (`^2.1.8`) & `@radix-ui/react-slot` (`^1.2.4`) — only used in `components/ui/form.tsx` (redundant alongside `@base-ui/react` and custom `Label`).

**Build/CLI tools mistakenly in `dependencies` (move to `devDependencies` or remove):**
- `shadcn` (`^4.2.0`) — CLI tool pulling `ts-morph`, `@modelcontextprotocol/sdk`, `hono`, `body-parser`, etc. into `prod` tree!
- `@tailwindcss/vite` (`^4.1.14`) — build-time plugin.
- `@vitejs/plugin-react` (`^5.0.4`) — build-time plugin.
- `tw-animate-css` (`^1.4.0`) — CSS build-time import (or remove if unused).

**Unused `devDependencies` (remove):**
- `@types/express` (`^4.17.21`) — **UNUSED** (AI Studio template leftover).
- `autoprefixer` (`^10.4.21`) — **UNUSED** (Tailwind v4 handles prefixing via Lightning CSS).
- `tsx` (`^4.21.0`) — **UNUSED** (no server TS scripts executed).

**Redundant / Removable Runtime Package:**
- `@emailjs/browser` (`^4.4.1`) — redundant with `POST /public/leads`.

### Code Quality & Dead Code Issues
- **6 Unused UI Component Files:** `components/ui/calendar.tsx`, `card.tsx`, `navigation-menu.tsx`, `popover.tsx`, `sheet.tsx`, `tabs.tsx` are never imported anywhere.
- **Dead Footer Newsletter Widget (`src/App.tsx:1399-1408`):** Renders an `<Input>` + `<Button>Join</Button>` with zero state, validation, or click/submit handler.
- **Tablet Navigation Gap (`src/App.tsx:121, 145`):** Desktop links show at `lg:flex` (`>=1024px`), mobile toggle hides at `md:hidden` (`>=768px`). Between `768px` and `1023px`, **no navigation links or menu button are visible**.
- **Duplicated `navigate` Helper:** Copy-pasted across `src/App.tsx:79`, `src/Catalogue.tsx:17`, `src/VeneerCategoryPage.tsx:18`, and `src/LegalPages.tsx:7`; home navigation back to `/` does not reset `window.scrollTo(0, 0)`.
- **Broken Links / Mismatched Sitemap Slugs:** `public/sitemap.xml` and `src/App.tsx:1066` link to `/veneers/burl`, `/veneers/teak`, `/veneers/oak`, which do not match `DEFAULT_CATALOG_CATEGORIES` slugs (`natural-veneer`, `fumed-veneer`, etc.) and will 404 unless defined in live CMS.
- **Missing Form Phone Field in EmailJS (`EnquiryDialog.tsx:96-101`, `App.tsx:1173-1178`):** EmailJS template `template_5i87ik5` omits `phone` even though `phone` is required on the form.

---

## 16. Testing and Benchmark Results

All checks below were executed directly in `c:\Projects\mbros-veneers-website` on December 17, 2026 without modifying tracked source files (`git status --short` clean).

### Executed Verification & Benchmarks

| Check / Benchmark | Environment & Conditions | Measured Result | Notes / Limitations |
|---|---|---|---|
| **TypeScript Type Check** (`npx tsc --noEmit`) | Windows, Node v24.14.1, TS 5.8.3 | **PASS (Exit 0, 0 errors)** | `tsconfig.json` has `strict` disabled (`noEmit: true`). |
| **Production Build** (`npx vite build`) | Vite 6.4.2, `.env` present (`VITE_API_URL` 51 chars, `VITE_TURNSTILE_SITE_KEY` 26 chars, `VITE_GA_MEASUREMENT_ID` empty) | **PASS in 8.85s** (`24` files in `dist/assets/`) | Built `dist/index.html` = `8,017` bytes. |
| **Bundle Size Breakdown** (`dist/assets/`) | Measured raw + `zlib.gzipSync` across all 24 built assets | **Total: 2,041.22 KiB raw / 1,522.40 KiB gzip**<br>- JS (8 chunks): `629.94 KiB` raw / `195.46 KiB` gzip<br>- CSS (1 file): `101.01 KiB` raw / `15.98 KiB` gzip<br>- WebP (12 files): `1,253.24 KiB` raw<br>- Fonts (3 `.woff2`): `57.03 KiB` raw | Top JS chunks: `react-dom` (`176.64 KiB`), `motion` (`124.88 KiB`), `index` (`110.57 KiB`), `forms` (`89.83 KiB`), `ui` (`64.55 KiB`), `vendor` (`47.37 KiB`), `react` (`12.65 KiB`), `emailjs` (`3.46 KiB`). |
| **Image Pixel Dimensions** (`src/assets/categories/*.webp`) | Binary VP8 header parser in Node | All 12 WebPs = **800×800 px** (`55,190` to `156,800` bytes) | Displayed in ~180px grid slots on homepage. |
| **Security Audit** (`npm audit --json` & `--omit=dev`) | npm lockfile evaluation | **27 vulnerabilities** (3 critical, 13 high, 9 moderate, 2 low); **412** prod / **14** dev deps | Same 27 appear under `--omit=dev` because `shadcn` and Vite plugins are in `dependencies`. |
| **Unit / Integration / E2E Tests** | Codebase inspection | **0 test files exist** | No test runner (`vitest`, `playwright`, `jest`) is configured. |

### Explicitly Unmeasured Metrics (Missing Access / Instrumentation)
- **Live Lighthouse / Core Web Vitals (FCP, LCP, INP, CLS, TTFB):** Not executed (no live browser Lighthouse run against production `mbrosveneers.com` performed).
- **MONE Cloud Run Latency, DB Query Plans (`EXPLAIN ANALYZE`), CPU/RAM & Billing:** Out-of-repo; no GCP / database access in this repository.
- **Exact Byte Sizes of External `.r2.dev` Images (`DSC*.JPG`, `IMG_*.JPG`, logo PNG):** Not fetched over the network per audit rules.

---

## 17. Scalability Analysis

*Assumptions:* Registered users only apply to internal staff / Design Partners in the separate MONE app (this public website has no user login). Public traffic projections below distinguish **Daily Active Visitors (DAU)**, **Peak Concurrent Users** (assuming 5× diurnal peak factor over 12 active hours), and **100,000 Registered/Monthly Reachable Visitors** (annualized/CRM scale).

| Scale Tier | Est. Peak Concurrent | Monthly Pageviews | Cloud Run API Calls (Current vs Optimized) | Frontend/CDN Bandwidth (Est.) | Bottlenecks & Failure Points (Current Architecture) |
|---|---|---|---|---|---|
| **10 DAU** | 1–2 | ~750 | ~1,000/mo → ~200/mo | ~2–4 GB/mo | **Cloud Run cold starts** on every visit (`main.tsx`); slow mobile initial load due to 630 KiB JS + 1.25 MiB WebPs. |
| **100 DAU** | 3–5 | ~7,500 | ~10,000/mo → ~1,500/mo | ~20–40 GB/mo | **EmailJS 200/mo free limit** hit if >6–7 enquiries/day (or 1 spam burst bypassing Turnstile). |
| **1,000 DAU** | 15–25 | ~75,000 | ~100,000/mo → ~15,000/mo | ~200–400 GB/mo | **`.r2.dev` rate limiting (`429`)** on 17 uncached R2 dev images; EmailJS requires paid tier (\$9–\$15/mo); Cloud Run DB wake-ups increase tail latency. |
| **10,000 DAU** | 150–250 | ~750,000 | ~1,000,000/mo → ~100,000/mo | ~2–4 TB/mo | **`.r2.dev` outage/throttling**, uncached `/public/catalog/products` hitting Cloud Run/DB on every `/catalogue` load, full-res 2000px images saturating mobile user bandwidth. |
| **100,000 Registered / Monthly Audience** | 300–600 | ~1.5M–3M | ~2M–4M/mo → ~150k–300k/mo | ~4–10 TB/mo | Without CDN-cached `/categories.json` & `/products.json` and `assets.mbrosveneers.com` custom domain, Cloud Run + DB costs escalate linearly with pageviews instead of staying near-flat at the CDN edge. |

---

## 18. Estimated Monthly Operating Cost

*(Date: December 17, 2026. Based on Cloudflare Pages/R2, Google Cloud Run, and EmailJS published pricing; local MONE Cloud Run instance sizing/DB tier is unmeasured.)*

- **Low Traffic (~10–100 DAU):**
  - Cloudflare Pages: **\$0/mo** (Free plan)
  - Cloudflare R2 + Turnstile + GA4: **\$0/mo** (within free tiers)
  - EmailJS: **\$0/mo** (<200 leads/mo) or **\$9/mo** if quota exceeded/abused
  - Cloud Run + DB (external MONE): **\$0–\$25/mo** (depends on GCP free tier vs always-on DB; unmeasured)
- **Growth Traffic (~1,000–10,000 DAU):**
  - EmailJS: **\$9–\$42/mo** (if kept; **\$0/mo** if removed)
  - Cloud Run + DB (external MONE): rises proportionally with uncached `/categories` & `/products` traffic (est. **\$15–\$100+/mo** depending on instance specs and DB tier — unmeasured)
  - Cloudflare Pages & R2 on Custom Domain: **\$0–\$5/mo** (Pages bandwidth unlimited; R2 Class B reads >95% edge-cached once moved off `.r2.dev`).

---

## 19. Cost Optimization Opportunities

### Categorized Action Summary
1. **Immediate Savings (Reduce current/risked monthly spend with zero functional loss):**
   - **Eliminate `@emailjs/browser`** (`EnquiryDialog.tsx`, `App.tsx`) and send staff email notifications inside `POST /public/leads`: removes EmailJS quota/subscription cost (**\$0–\$42/mo**) and closes the Turnstile bypass.
   - **Stop unconditional `fetchCatalogCategories()` in `src/main.tsx:10`**: add a 15-minute `localStorage` TTL and only refresh on routes that render categories (`/`, `/catalogue`, `/veneers/*`), cutting scale-to-zero Cloud Run wake-ups immediately.
   - **Remove Google News `publisher.js`** (`index.html:108`) & unused Google Fonts `Inter` (`index.html:35`).
2. **Performance Improvements (Faster UX, lower browser CPU/RAM/network):**
   - **Code-split routes & dialogs (`React.lazy`)** in `src/App.tsx`: stops modulepreloading `Catalogue`, `VeneerCategoryPage`, `SharedProjectPage`, `LegalPages`, `EnquiryDialog`, `forms`, and `motion` when unused.
   - **Fix `ShowroomGallery` (`src/App.tsx:986`) & `Hero` scroll indicator**: pause Framer Motion loops when off-screen (`useInView`) or when `prefers-reduced-motion` is set.
   - **Remove `opacity-[0.02]` R2 JPEG (`src/Catalogue.tsx:232`)** and switch `CatalogueCard` / `VeneerCategoryPage` grids to `thumbnailUrlFor()` with `srcSet`.
   - **Re-encode 12 category WebPs** from `800×800` (**1,253 KiB**) to `400×400` (~350 KiB), clean `src/index.css` duplicate theme blocks, and delete 6 unused `components/ui/*` files.
   - **Change `_headers`** HTML `Cache-Control` from `no-cache, no-store, must-revalidate` to `no-cache, must-revalidate` to restore bfcache.
3. **Future Scalability (Prevent disproportionate cost growth at 1,000–100,000 users):**
   - **Migrate all 17 `.r2.dev` URLs to `assets.mbrosveneers.com`** with WebP `-thumb` variants and immutable edge caching.
   - **Publish static `categories.json` / `products.json` to R2** from MONE CMS on inventory/category mutations so public browsing requires **zero** Cloud Run/DB hits at any traffic scale.

### Mandatory Cost Comparison Table

| Metric | Current | Optimized Estimate | Potential Saving |
|---|---|---|---|
| **Backend CPU** *(Cloud Run MONE API — unmeasured server-side)* | 1+ request per **every** page load (`main.tsx`), triggering frequent cold starts | Only catalogue/category visits past 15m TTL (or 0 if R2 static JSON) | **~70–95% fewer** public read invocations |
| **RAM** *(Client Browser & Out-of-Repo Server)* | Client: 630 KiB JS + 100× 2000px decoded imgs + GPU layer for continuous marquee; Server: *Unmeasured* | Client: Lazy chunks + 400px thumbnails + paused marquee | **~45–75% lower** client image/JS memory |
| **Database load** *(Out-of-Repo MONE DB)* | *Unmeasured* (driven by uncached `/categories` & `/products` hits) | CDN/R2-cached reads + cached `/products` reuse | **~70–95% fewer** public catalog DB reads |
| **Database storage** *(Out-of-Repo MONE DB)* | *Unmeasured* | *Unmeasured* | *Unmeasured* |
| **External API calls** | 1 Cloud Run `/categories` per load + 1 EmailJS per lead + Google Fonts `Inter` + News `publisher.js` | 0 EmailJS, 0 `publisher.js`, 0 `Inter`, gated `/categories` | **100% EmailJS & SwG eliminated**; **~70–85%** fewer API reads |
| **AI token consumption** | **0 tokens** (unused `GEMINI_API_KEY` define in `vite.config.ts`) | **0 tokens** (define removed) | **\$0/mo** (prevents accidental key exposure) |
| **Third-party API expenditure** | EmailJS **\$0–\$42/mo** (200 free cap + abuse risk); Turnstile/GA4 **\$0/mo** | **\$0/mo** (notifications consolidated in MONE backend) | **Up to \$9–\$42/mo** + spam risk eliminated |
| **File storage** *(Bundled + R2)* | `dist/assets/` WebPs = **1,253.24 KiB**; R2 bucket = *Unmeasured* | Bundled WebPs `400×400` ≈ **~350 KiB**; R2 converted to WebP | **~900 KiB** repo asset savings (**~72%**) |
| **Network transfer** | **2,041 KiB** build assets + 17 uncached `.r2.dev` raw JPG/PNGs + `opacity-[0.02]` bg JPEG + `Inter` + `publisher.js` | Lazy JS (**~250–350 KiB** initial) + smaller CSS + `assets.mbrosveneers.com` WebP thumbs + bfcache | **~45–65% lower** initial & repeat page weight |
| **Infrastructure cost** | Cloudflare Pages **\$0** + R2 **\$0** + Cloud Run/DB *(Unmeasured, est. \$0–\$40+/mo)* | Cloudflare Pages/R2 **\$0** + minimal Cloud Run (leads only if catalog on R2) | Prevents Cloud Run scaling spend at growth |
| **Total monthly operating cost** | **\$0–\$80+/mo** *(est.; Cloud Run/DB exact bill unmeasured)* | **\$0–\$20/mo** *(website edge/API overhead near \$0)* | **100% EmailJS savings + ~70–95% public API offload** |

---

## 20. Prioritized Bug and Improvement Register

| Issue ID | Severity | Module | File | Location | Problem | Evidence | Impact | Root cause | Recommendation | Expected benefit | Risk | Effort | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **AUD-01** | **P0** | Lead Forms / EmailJS | `components/EnquiryDialog.tsx`, `src/App.tsx` | `EnquiryDialog.tsx:93-103`, `App.tsx:231-241, 1170-1180` | Client-side `emailjs.send()` duplicates `POST /public/leads` with public keys (`service_cgxlu6r`, `NPtOCVI7yLpyBNURh`) | Sequential `await submitPublicLead(...)` then `await emailjs.send(...)` | Turnstile bypass spam, \$9–\$42/mo EmailJS overage, 2× submit latency, partial failure drops user feedback after CRM insert, missing `phone` in `template_5i87ik5` | Email alerts added in frontend instead of backend lead handler | Remove `@emailjs/browser` & move lead notification email to MONE `POST /public/leads` | Saves \$0–\$42/mo, halves submit latency, closes Turnstile bypass | Low (once backend email verified) | Low | Submit all 3 forms; verify CRM lead + staff email arrive & no `emailjs.com` request in Network tab |
| **AUD-02** | **P0** | Anti-Bot / Forms | `components/TurnstileWidget.tsx`, `EnquiryDialog.tsx`, `src/App.tsx`, `src/SharedProjectPage.tsx` | `TurnstileWidget.tsx:45-97`, `EnquiryDialog.tsx:73-77` | Single-use Turnstile token never resets after submission/error; unset key silently blocks all forms | `TurnstileWidget` only exposes `onToken`; forms keep spent `turnstileToken` on error and disable button when `!turnstileToken` | Retrying a failed submit always fails server-side verification; misconfigured env breaks all lead capture silently | Missing `reset` callback/prop and missing fallback error UI | Expose `resetKey` prop calling `window.turnstile.reset(widgetIdRef.current)` in `finally` / error; render fallback contact notice if `!TURNSTILE_SITE_KEY` | Fixes broken retries & silent lead loss | Low | Force API 500, verify Turnstile resets & retry succeeds |
| **AUD-03** | **P1** | API Client / Bootstrap | `src/main.tsx`, `src/catalog/api.ts` | `main.tsx:10`, `api.ts:43-99` | Unconditional `fetchCatalogCategories()` wakes scale-to-zero Cloud Run on every route & reload | Top-level `fetchCatalogCategories()` runs before React mount; `localStorage` cache has no TTL | Unnecessary Cloud Run cold starts, CPU/DB cost, and wasted requests on `/privacy`, `/shared/*`, and bounces | Pre-warm placed globally in `main.tsx` without route check or TTL | Add `fetchedAt` TTL (15 min) in `localStorage` & call only in category-consuming routes (or host static JSON on R2) | **~70–85% fewer** Cloud Run `/categories` invocations | Low | Load `/privacy` & `/shared/x` -> 0 `/categories` calls; reload `/` within TTL -> 0 API calls |
| **AUD-04** | **P1** | Bundle / Code Splitting | `src/App.tsx` | `App.tsx:3-7, 24, 50` | Static imports defeat `vite.config.ts` `manualChunks` | `dist/index.html` injects `<link rel="modulepreload">` for all 8 JS chunks (`629.94 KiB` raw) | Every visitor downloads/parses `Catalogue`, `VeneerCategoryPage`, `SharedProjectPage`, `LegalPages`, `forms`, `emailjs` upfront | Missing `React.lazy()` + `<Suspense>` on routes & dialogs | Lazy-load non-home routes, dialogs, and below-the-fold `ContactSection` | **~45–55% reduction** in initial homepage JS | Low | Run `vite build` & verify `dist/index.html` omits `forms`/`Catalogue` modulepreloads |
| **AUD-05** | **P1** | Animations / CPU | `src/App.tsx` | `App.tsx:986-1008, 781-788` | `ShowroomGallery` infinite marquee never pauses off-screen | `sectionRef` declared with pause comment on line 986, never observed; `repeat: Infinity` runs 60fps always | Continuous GPU/CPU & battery drain on mobile and background sections | Unfinished viewport observer implementation | Attach `useInView` / `IntersectionObserver` + `prefers-reduced-motion` to pause `ShowroomGallery` & `Hero` scroll indicator | Eliminates idle off-screen compositor/CPU activity | Low | Verify animation pauses when scrolled out of view in DevTools Performance |
| **AUD-06** | **P1** | Image Delivery / CDN | `index.html`, `src/App.tsx`, `src/Catalogue.tsx`, `src/VeneerCategoryPage.tsx` | `App.tsx:352-364, 958, 978-984, 1079-1082`, `Catalogue.tsx:232` | 17 raw JPG/PNGs served from rate-limited `.r2.dev` dev URL instead of `assets.mbrosveneers.com` | Hardcoded `pub-7357fd3d80834c06ae56c110336d6783.r2.dev` URLs | Bypasses custom-domain Cache Rules; `.r2.dev` rate-limit (`429`) risk under traffic | Assets uploaded to default bucket URL before custom domain setup | Re-encode to WebP (`-thumb` + full) & serve from `assets.mbrosveneers.com` | Near-100% edge cache hit, zero `.r2.dev` 429 risk | Low | Confirm zero `r2.dev` requests in Network tab |
| **AUD-07** | **P1** | Images / Bandwidth | `src/assets/categories/*.webp`, `src/Catalogue.tsx`, `src/VeneerCategoryPage.tsx` | `Catalogue.tsx:101, 232`, `VeneerCategoryPage.tsx:214` | Oversized `800×800` fallback WebPs (`1.25 MiB`), full-res 2000px grid images, and `opacity-[0.02]` bg JPEG | `CatalogueCard` skips `thumbnailUrlFor()`; `Catalogue.tsx:232` fetches full JPEG for 2% opacity | Wastes 1–5+ MB per visit on mobile | `thumbnailUrlFor` omitted on product grids; raw 800px assets bundled | Use `thumbnailUrlFor()` on grid cards; resize bundled category WebPs to `400×400`; replace `opacity-[0.02]` JPEG with CSS grain | **~65–75% smaller** bundled WebPs & grid transfers | Low | Inspect `dist/assets/*.webp` sizes and Network image transfer |
| **AUD-08** | **P1** | Dependencies / Security | `package.json`, `components/ui/*` | `package.json:13-45` | Dev/CLI tools (`shadcn`, Vite/Tailwind plugins) in `dependencies`; 6 unused UI files; 27 audit vulns | `npm audit --omit=dev` flags 412 prod packages & 27 vulns (`vite`, `zod`, `shadcn`, `ts-morph`, `hono`) | Bloated CI/prod installs; vulnerable `vite` & `zod`; unused `.rdp-*` CSS in prod bundle | `shadcn` & template deps left in `dependencies` | Move build tools to `devDependencies`, remove unused deps & 6 unused `ui/*` files, upgrade `vite` & `zod` | Eliminates ~300 prod packages & critical/high dev vulns | Medium (test Vite/Zod upgrade) | Re-run `npm audit`, `tsc --noEmit`, `vite build` |
| **AUD-09** | **P1** | Reliability / API | `src/catalog/api.ts` | `api.ts:49, 137, 163, 196` | `fetch()` calls lack timeouts | No `AbortController` or `AbortSignal.timeout()` | Hung Cloud Run cold start leaves UI spinning/disabled forever | Default `fetch` has no timeout | Add `signal: AbortSignal.timeout(10000)` (15s for POST) + friendly retry message | Prevents infinite loading states | Low | Throttle network offline/stall in DevTools and verify clean error state |
| **AUD-10** | **P2** | CSS & Fonts | `src/index.css`, `index.html` | `index.css:4-269`, `index.html:34-39` | Conflicting duplicate `:root`/`@theme` CSS blocks + unused Google Fonts `Inter` + 57 KiB Geist (`cyrillic`) | `index.css:149` overrides `Inter` with `Geist Variable`; `index.css:191` overwrites HSL `--background` | Unused `Inter` network request, 101 KiB CSS, unexpected color/font overrides | `shadcn init` appended over custom CSS without merging | Merge into single `@theme`/`:root`, remove `Inter` from Google Fonts, subset Geist to `latin` (or drop Geist) | **~30–40% smaller** CSS & fewer font downloads | Low | Visual diff check across all routes |
| **AUD-11** | **P2** | Caching / bfcache | `public/_headers` | `_headers:4-8, 16-17` | `no-store` on `/` & `/*.html` disables browser bfcache; unused `/logo*` rule; no CSP | `Cache-Control: no-cache, no-store, must-revalidate` | Browser reloads full page on Back/Forward navigation | Overly strict cache header meant to prevent stale HTML | Replace `no-store` with `no-cache, must-revalidate`; add `Content-Security-Policy` | Restores instant Back/Forward navigation (bfcache) | Low | Check Chrome DevTools Application → Back/forward cache |
| **AUD-12** | **P2** | Navigation / UI | `src/App.tsx` | `App.tsx:121, 145, 108, 1098, 1387-1388` | Tablet navbar (`768px–1023px`) hides all nav links & hamburger; 4 links trigger full page reload | `lg:flex` vs `md:hidden`; missing `onClick` `navigate()` on logo & footer links | Tablet users have no header navigation; internal clicks reload entire SPA | Breakpoint mismatch & missed `onClick` handlers | Align breakpoints (`md:flex` / `lg:hidden` consistently) & use shared `navigate()` helper with `scrollTo(0,0)` | Fixes tablet UX & preserves SPA cache | Low | Test at `768px`, `900px`, `1024px` widths; click all links |
| **AUD-13** | **P2** | Third-Party Script | `index.html`, `src/App.tsx` | `index.html:108`, `App.tsx:1380` | Google News `publisher.js` loaded globally on all routes | `<script async src="https://news.google.com/swg/js/v1/publisher.js">` | Unnecessary external JS/DNS/TLS on non-news B2B site | Footer preferred-source button widget | Remove `publisher.js` unless actively verified for Google News publisher program | Faster third-party budget & fewer external hosts | Low | Verify page load without `news.google.com` |
| **AUD-14** | **P2** | SEO / Routing | `public/sitemap.xml`, `src/App.tsx`, `src/SharedProjectPage.tsx` | `sitemap.xml:25-43`, `App.tsx:1066`, `SharedProjectPage.tsx:49-56` | `/veneers/burl`, `/teak`, `/oak` don't match default category slugs; `SharedProjectPage` leaks `noindex` meta on back nav | `DEFAULT_CATALOG_CATEGORIES` uses `natural-veneer`, `fumed-veneer`, etc.; `useEffect` has no cleanup | Potential 404s for search crawlers & `Offers` CTA; `noindex` persists after back navigation | Static sitemap/CTA out of sync with CMS slugs; missing `useEffect` cleanup | Sync `sitemap.xml` & `App.tsx:1066` with real category slugs; clean up `robots` meta on `SharedProjectPage` unmount | Eliminates crawler 404s & `noindex` leak | Low | Inspect DOM `<meta name="robots">` after `/shared/x` -> Back |
| **AUD-15** | **P3** | Dead UI / Config / Perf | `src/App.tsx`, `vite.config.ts`, `src/Catalogue.tsx`, `components/TurnstileWidget.tsx` | `App.tsx:1399-1408`, `vite.config.ts:12`, `Catalogue.tsx:279-296`, `TurnstileWidget.tsx:23` | Footer newsletter button does nothing; `GEMINI_API_KEY` define in `vite.config.ts`; `O(C×N)` count filter in JSX; uncapped Turnstile poll loop | No `onClick`/`onSubmit` on newsletter; unused `define`; `.filter()` inside `.map()`; `setTimeout(check, 50)` | Dead UX, future secret-leak footgun, minor wasted allocations, infinite poll if script blocked | Unfinished template remnants | Wire or remove newsletter; delete `GEMINI_API_KEY` define; memoize category counts; cap Turnstile check retries + cleanup | Cleaner UX, safer build config, bounded polling | Low | Inspect DOM, `vite.config.ts`, and blocked-script behavior |

---

## 21. Recommended Architecture Improvements

1. **Static-First Catalogue Snapshot on R2 (`assets.mbrosveneers.com`):** Have the MONE CMS write `catalog/categories.json` and `catalog/products.json` to `assets.mbrosveneers.com` on publish/inventory update (with `Cache-Control: public, max-age=60, stale-while-revalidate=300`). This decouples 100% of public catalog browsing from Google Cloud Run cold starts and DB reads, leaving Cloud Run solely for `GET /public/project-share/:token` and `POST /public/leads`.
2. **Unified Server-Side Lead Pipeline:** Handle CRM persistence, Turnstile verification, and staff email/WhatsApp notifications inside `POST /public/leads`. Delete `@emailjs/browser` from the frontend.
3. **True Route & Modal Code Splitting:** Split `Catalogue`, `VeneerCategoryPage`, `SharedProjectPage`, `LegalPages`, and dialog form bodies behind `React.lazy()` + `<Suspense>`, and keep only the lightweight landing shell in the entry bundle.
4. **Single Custom-Domain Media Origin:** Migrate all 17 `.r2.dev` assets onto `assets.mbrosveneers.com` as WebP with `-thumb.webp` variants and responsive `srcSet`.

---

## 22. Immediate Action Plan (Quick Wins — 1–3 Days)

1. Remove `@emailjs/browser` calls once MONE `POST /public/leads` sends staff emails server-side (**AUD-01**).
2. Fix `TurnstileWidget` token reset on error/completion and add `AbortSignal.timeout()` to `src/catalog/api.ts` (**AUD-02, AUD-09**).
3. Remove `fetchCatalogCategories()` from `src/main.tsx` and add a 15-minute `localStorage` TTL (**AUD-03**).
4. Delete `vite.config.ts` `GEMINI_API_KEY` define, remove `no-store` from `public/_headers`, fix tablet `Navbar` breakpoints, and clean up `SharedProjectPage` `robots` meta on unmount (**AUD-11, AUD-12, AUD-14, AUD-15**).
5. Remove `opacity-[0.02]` background JPEG in `src/Catalogue.tsx:232` and attach `useInView` pause to `ShowroomGallery` (**AUD-05, AUD-07**).

---

## 23. 30-Day Optimization Roadmap

- **Week 1 (Bundle & Dependencies):** Move `shadcn`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `dotenv`, `tw-animate-css` out of `dependencies`; delete 6 unused `components/ui/*` files and unused `devDependencies`; upgrade `vite` (`>=6.4.6+`) and `zod` (`>=4.6.6+`); consolidate `src/index.css` and remove unused Google Fonts `Inter`.
- **Week 2 (Code Splitting & Assets):** Implement `React.lazy()` for non-home routes and dialogs; re-encode the 12 bundled category WebPs to `400×400`; convert and move all 17 `.r2.dev` assets to `assets.mbrosveneers.com` with `-thumb.webp`; enable `thumbnailUrlFor()` on `CatalogueCard` and `VeneerCategoryPage`.
- **Week 3 (SEO, Security & Tests):** Sync `public/sitemap.xml` and `/veneers/burl` links with live CMS slugs; add `Content-Security-Policy` in `public/_headers`; fix or remove the dead Footer newsletter; add Playwright smoke tests + `vitest` unit tests for `api.ts`, `attribution.ts`, and form validation.

---

## 24. 90-Day Scalability Roadmap

- **Days 31–60 (Edge Decoupling):** Publish static `categories.json` and `products.json` from MONE CMS to Cloudflare R2 (`assets.mbrosveneers.com`), eliminating Cloud Run cold starts on public catalog browsing. Add automated Lighthouse CI checks on PRs with budgets (Initial JS ≤ 120 KiB gzip, CSS ≤ 12 KiB gzip, LCP ≤ 2.5s on Slow 4G).
- **Days 61–90 (Scale Readiness):** Enable `"strict": true` in `tsconfig.json`; implement cursor/category pagination if showroom catalog exceeds 100 lots; add Cloudflare Web Analytics or GA4 + Sentry/lightweight error reporting with sampling so reliability regressions are caught without increasing hosting spend.

---

## 25. Final Production Readiness Assessment

**Verdict: Conditionally Production-Ready — Needs P0 & High-ROI P1 Remediation.**

The site currently functions visually for basic browsing, and several thoughtful patterns already exist (Turnstile server-side verification, `defaultCategories.ts` seed, `thumbnailUrlFor()`, and `attribution.ts` campaign preservation). However, **it is not yet cost-hardened or performance-optimized**:
- **Critical blockers (P0):** Client-side EmailJS exposure creates an unauthenticated Turnstile bypass and partial-failure bug, while `TurnstileWidget` fails to reset spent tokens on retry.
- **High-impact cost & speed gaps (P1):** Unconditional Cloud Run wake-ups in `main.tsx`, `.r2.dev` dev URLs for 17 core images, `629.94 KiB` of preloaded JS, `1.25 MiB` of oversized category WebPs, `412` bloated `dependencies` with 27 audit advisories, and missing `fetch` timeouts.

Addressing the Immediate Action Plan and Week 1–2 items will make `mbros-veneers-website` significantly faster on mobile networks, eliminate avoidable third-party/Cloud Run waste, and bring operating costs close to **\$0/month** on Cloudflare's edge up to thousands of daily visitors.
