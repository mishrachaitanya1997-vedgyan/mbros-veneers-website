# ENGINEERING AUDIT VALIDATION AND DEEP DIVE

**Repository:** `mbros-veneers-website` (`c:\Projects\mbros-veneers-website`)  
**Original Audit Reviewed:** `ENGINEERING_PERFORMANCE_AND_COST_AUDIT.md`  
**Validation Date:** December 17, 2026  
**Engagement Type:** Independent Second-Stage Technical Verification, Live Profiling & Infrastructure Deep Dive (Report-Only; zero source files modified)

---

## Executive Summary of Validation Findings

This second-stage investigation re-verified all 15 original findings (`AUD-01`–`AUD-15`), discovered **live GCP project access** (`mbrosveneers` / `25150386328`, `asia-south1`) for the MONE Cloud Run backend, executed **live HTTP `HEAD`/`GET` asset & header audits**, and ran **headless Microsoft Edge DevTools Protocol (CDP) profiling** against live `https://mbrosveneers.com/` and `https://mbrosveneers.com/catalogue`.

### Major Corrections & New Empirical Discoveries

1. **Uncommitted Working-Tree Remediation (`09:02` Local Changes) — `AUD-01` Already Resolved Locally (Pending Deployment):**
   - Between the Stage 1 audit and this Stage 2 validation, uncommitted edits in the working tree removed `@emailjs/browser` from [package.json](file:///c:/Projects/mbros-veneers-website/package.json), [vite.config.ts](file:///c:/Projects/mbros-veneers-website/vite.config.ts), [EnquiryDialog.tsx](file:///c:/Projects/mbros-veneers-website/components/EnquiryDialog.tsx), and [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx), and introduced a new Cloudflare Pages Function at [functions/api/lead.ts](file:///c:/Projects/mbros-veneers-website/functions/api/lead.ts) (`POST /api/lead`) that verifies Turnstile via `POST ${API_URL}/public/leads` (`AbortSignal.timeout(15000)`) and then sends staff emails server-side via **Resend** (`AbortSignal.timeout(10000)`).
   - **Important:** Live `https://mbrosveneers.com/` profiled in Section 6 still served the pre-`09:02` bundle (`emailjs` chunk present), so this fix is **Already resolved in source** but **pending Cloudflare Pages deployment** + `RESEND_API_KEY` env config.
2. **Image Payload Is 10× Worse Than Stage 1 Estimated (`54.18 MiB` Total Uncached `.r2.dev` Assets):** Live `HEAD`/`GET` measurements proved the 17 `pub-7357fd3d80834c06ae56c110336d6783.r2.dev` assets total **56,815,566 bytes (`54.18 MiB`)**—including three individual DSLR JPEGs at **9.47–9.69 MiB each**—served with **`Cache-Control: null`** and **`CF-Cache-Status: null`**. Live CDP profiling on `/` recorded **`16,142.6 KiB` (`15.76 MiB`)** transferred on a single load + scroll-to-bottom, and revealed that **`M BROS VENEERS & PLY LOGO.PNG` (`367.0 KiB`) is downloaded TWICE** per page load due to `<link rel="preload">` + `<link rel="icon">` + missing `Cache-Control`.
3. **Stage 1 Overestimated Current Cloud Run & Email Cost (`\$0/mo` Actual Today):**
   - Live 7-day Cloud Run logs (`mbros-api`) show **265** total `/public/*` requests/week (`126` `/categories`, `112` `/products`, `10` `/public/leads`, `8` `/public/project-share/*`). At ~43 leads/month and ~1,140 public API requests/month, Cloud Run (180k vCPU-s, 2M req/mo free tier) and Resend (3,000 emails/mo free tier) cost **\$0.00/mo**.
   - Stage 1's architectural recommendation to build a **static JSON pipeline on R2** is **overengineered**: `mbros-api` *already* returns `Cache-Control: public, max-age=60, stale-while-revalidate=300`, and simply lacks a Cloudflare-proxied custom domain (`api.mbrosveneers.com`) in front of `*.run.app`.
4. **Live Verification of `-thumb.webp` & Broken Sitemap Slugs:**
   - All **32 of 32** product image URLs returned by `GET /public/catalog/products` already have valid `-thumb.webp` siblings on `assets.mbrosveneers.com` (`3,068,584 B` full vs `235,478 B` thumbs — **13× smaller**, `CF-Cache-Status: HIT`).
   - Live `GET /public/catalog/categories` returned 14 slugs (`natural-veneer(4)`, `dyed-veneer(3)`, and 12 with `0` stock); `burl`, `teak`, and `oak` do **not** exist, confirming all 3 category URLs in `public/sitemap.xml` and the homepage `Offers` CTA (`/veneers/burl`) 404 today.
5. **Stage 1 Overstated Font/CSS Transfer Savings:** CDP & CSS inspection confirmed `Inter` `.woff2` files are not downloaded when unused, and `@font-face` `unicode-range` prevents `cyrillic`/`latin-ext` Geist subsets from loading on English pages (`Stylesheet` total transfer = **`18.2 KiB`**).

---

## 1. Validation of All 15 Original Audit Findings (`AUD-01`–`AUD-15`)

| ID | Original Claim & Severity | Validation Status | Re-Verified Evidence & Technical Corrections | Revised Severity |
|---|---|---|---|---|
| **AUD-01** | Client-side `emailjs.send()` duplicates `POST /public/leads`, exposes credentials (`service_cgxlu6r`, `NPtOCVI7yLpyBNURh`), enables Turnstile bypass (`P0`) | **Already resolved** *(in working tree; pending deploy)* | Uncommitted changes removed `@emailjs/browser` from [package.json](file:///c:/Projects/mbros-veneers-website/package.json), [vite.config.ts](file:///c:/Projects/mbros-veneers-website/vite.config.ts), [EnquiryDialog.tsx](file:///c:/Projects/mbros-veneers-website/components/EnquiryDialog.tsx), and [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx), replacing it with server-side Resend notifications in [functions/api/lead.ts](file:///c:/Projects/mbros-veneers-website/functions/api/lead.ts) (`POST /api/lead`) gated behind `/public/leads`. **Note:** Live `mbrosveneers.com` has not yet been redeployed with these edits, and `DEFAULT_FROM` uses `noreply@mbrosveneers.in` (see `NEW-06`). | **Resolved** *(Deploy + verify)* |
| **AUD-02** | Single-use Turnstile token never resets on error/retry; unset key silently blocks all forms (`P0`) | **Confirmed** *(Nuance added)* | Verified in [TurnstileWidget.tsx](file:///c:/Projects/mbros-veneers-website/components/TurnstileWidget.tsx#L45-L97), [EnquiryDialog.tsx](file:///c:/Projects/mbros-veneers-website/components/EnquiryDialog.tsx#L73-L77), [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L209-L213), [SharedProjectPage.tsx](file:///c:/Projects/mbros-veneers-website/src/SharedProjectPage.tsx#L239-L242). **Nuance:** Closing/reopening `Dialog` unmounts `TurnstileWidget` (resetting it), so the broken state persists specifically on inline `ContactSection`, `SharedProjectPage`, and open-modal retries. | **P1** |
| **AUD-03** | Unconditional `fetchCatalogCategories()` in `src/main.tsx:10` wakes scale-to-zero Cloud Run on every load & reload (`P1`) | **Partially confirmed** | Verified in [main.tsx](file:///c:/Projects/mbros-veneers-website/src/main.tsx#L10). Cold-start latency measured at **`1.65s–1.68s`** in GCP logs (`maxScale: 4`, `minScale` unset). **Correction:** `mbros-api` *already* sends `Cache-Control: public, max-age=60, stale-while-revalidate=300`, so browser reloads within 5 min don't hit Cloud Run; however, non-catalogue routes (`/privacy`, `/shared/*`) and cold visits do trigger unnecessary 1.68s boots. Cash saving today = **\$0/mo** (inside GCP free tier). | **P2** *(Latency)* |
| **AUD-04** | Static imports in `App.tsx` defeat `vite.config.ts` `manualChunks`, modulepreloading all 8 JS chunks (`629.94 KiB` raw) (`P1`) | **Confirmed** *(Nuance added)* | Verified in [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L3-L7) & `dist/index.html` (`emailjs` chunk removed in working tree, 7 chunks remain). **Nuance:** `ContactSection` renders on `/` and uses `forms` (`89.83 KiB` raw). Lazy-loading only routes/dialogs won't defer `forms` unless `ContactSection` is also deferred via `IntersectionObserver`. | **P1** |
| **AUD-05** | `ShowroomGallery` declares unused `sectionRef` and runs infinite animation continuously; `Hero` text `opacity: 0` delays LCP (`P1`) | **Confirmed** | Verified in [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L977-L998) & [L672-L675](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L672-L675). CDP trace proved `H1` **is** the Homepage LCP element (`796ms`), confirming `initial={{ opacity: 0 }}` directly delays LCP. `ShowroomGallery` marquee is GPU-composited (`LayoutCount: 46`), so impact is GPU/battery & `prefers-reduced-motion`, not main-thread layout thrash. | **P1** |
| **AUD-06** | 17 raw assets served from `.r2.dev` without edge caching instead of `assets.mbrosveneers.com` (`P1`) | **Confirmed — Severity Upgraded** | Live `HEAD`/`GET` proved `.r2.dev` serves **54.18 MiB** (`56,815,566 B`) with **`Cache-Control: null`** and **`CF-Cache-Status: null`**, whereas `assets.mbrosveneers.com` returns **`CF-Cache-Status: HIT`** and **`max-age=31536000, immutable`**. CDP recorded **`15.18 MiB`** of image transfer on `/` alone. | **P0** |
| **AUD-07** | Oversized `800×800` fallback WebPs (`1,253 KiB`), full-res grid images, and `opacity-[0.02]` bg JPEG (`P1`) | **Confirmed** | Live check proved **32/32** product images on `assets.mbrosveneers.com` have `-thumb.webp` siblings (**3.07 MB full vs 235 KB thumbs**). [Catalogue.tsx](file:///c:/Projects/mbros-veneers-website/src/Catalogue.tsx#L232) downloads an `81,341 B` JPEG for 2% opacity. Currently only 7 products are live, so current grid savings are ~700 KiB (growing to 10+ MB at 100 products). | **P1** |
| **AUD-08** | Dev/CLI tools (`shadcn`, Vite/Tailwind plugins) in `dependencies`; 6 unused `components/ui/*` files; 27 audit vulns (`P1`) | **Confirmed** *(Scope clarified)* | Verified in [package.json](file:///c:/Projects/mbros-veneers-website/package.json#L13-L44) & `npm audit --omit=dev` (`412` prod packages, `27` vulns). **Clarification:** Since deployment is static HTML/JS/CSS on Cloudflare Pages, `vite`/`hono`/`cross-spawn`/`@modelcontextprotocol/sdk` vulns only affect dev/CI machines—only `zod <4.6.6` ships to browsers. `.rdp-*` rules from unused `calendar.tsx` confirmed inside compiled CSS. | **P2** |
| **AUD-09** | `fetch()` calls in `api.ts` lack timeouts (`P1`) | **Partially confirmed** *(Server-side fixed in `functions/api/lead.ts`)* | Browser-side calls in [api.ts](file:///c:/Projects/mbros-veneers-website/src/catalog/api.ts#L49) (`getJson`, `fetchProjectShare`, `submitPublicLead`, `submitSharedProjectEnquiry`) still lack `AbortSignal.timeout()`. Note: new [functions/api/lead.ts](file:///c:/Projects/mbros-veneers-website/functions/api/lead.ts#L162) properly sets `15000ms` / `10000ms` timeouts server-side. | **P1** |
| **AUD-10** | Conflicting duplicate CSS blocks in `index.css`, unused Google Fonts `Inter`, 57 KiB Geist (`P2`) | **Partially confirmed** | Duplicate `:root`/`@theme` and `hsl(oklch(...))` mismatch verified in [index.css](file:///c:/Projects/mbros-veneers-website/src/index.css#L20-L257). **Correction:** Browser `unicode-range` skips `cyrillic`/`latin-ext` Geist subsets and unused `Inter` `.woff2` files; CDP measured total `Stylesheet` transfer at **`18.2 KiB`**. Real savings are ~5–8 KiB compressed + cleaner CSS cascade. | **P2** |
| **AUD-11** | `no-store` in `_headers` disables bfcache; missing CSP; unused `/logo*` (`P2`) | **Partially confirmed** | Live headers confirmed `no-cache, no-store, must-revalidate` on `/` (disabling bfcache) and missing CSP, **but** `/catalogue` already returns `public, max-age=0, must-revalidate` (bfcache already works on subroutes). | **P2** |
| **AUD-12** | Tablet navbar hides links (`768px–1023px`); 4 internal links reload page (`P2`) | **Confirmed** | Verified in [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L120) (`lg:flex`) vs [L144](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L144) (`md:hidden`), and lines `107, 1088, 1367-1368`. | **P2** |
| **AUD-13** | Google News `publisher.js` loaded globally on all routes (`P2`) | **Confirmed** | Verified in [index.html](file:///c:/Projects/mbros-veneers-website/index.html#L108) and [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L1360). | **P3** |
| **AUD-14** | `sitemap.xml` & `Offers` CTA `/veneers/burl` 404; `SharedProjectPage` leaks `noindex` (`P2`) | **Confirmed** | Live API check proved `burl`, `teak`, and `oak` do not exist in `GET /public/catalog/categories`; [SharedProjectPage.tsx](file:///c:/Projects/mbros-veneers-website/src/SharedProjectPage.tsx#L47-L56) lacks `useEffect` cleanup. | **P2** |
| **AUD-15** | Dead Footer newsletter; `GEMINI_API_KEY` define; `O(C×N)` count filter; uncapped Turnstile poll (`P3`) | **Confirmed** | Verified in [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L1379-L1388), [vite.config.ts](file:///c:/Projects/mbros-veneers-website/vite.config.ts#L12), [Catalogue.tsx](file:///c:/Projects/mbros-veneers-website/src/Catalogue.tsx#L279-L296), [TurnstileWidget.tsx](file:///c:/Projects/mbros-veneers-website/components/TurnstileWidget.tsx#L22-L26). `O(C×N)` over 7 products is negligible (~98 ops/render). | **P3** |

---

## 2. Newly Discovered Issues (Stage 2)

1. **NEW-01 (`P0` / Bandwidth): Logo PNG (`375,805 B` / `367.0 KiB`) Downloaded Twice on Every Load:**
   - **Evidence:** CDP traces on both `/` (`durMs: 614` + `560`) and `/catalogue` (`durMs: 503` + `222`) show `M%20BROS%20VENEERS%20%26%20PLY%20LOGO.PNG` fetched twice.
   - **Root Cause:** [index.html](file:///c:/Projects/mbros-veneers-website/index.html#L19-L30) declares both `<link rel="icon">` and `<link rel="preload" as="image">` against `.r2.dev`, which returns `Cache-Control: null`—forcing the browser to re-download the 367 KiB PNG instead of reusing it from HTTP cache.
   - **Fix:** Move logo to `assets.mbrosveneers.com` as a small WebP/PNG (`<30 KiB`) with `max-age=31536000, immutable` and drop the oversized favicon preload.

2. **NEW-02 (`P0` / Bandwidth): `54.18 MiB` of Raw Uncached Camera JPEGs on Homepage:**
   - **Evidence:** Live `HEAD` measurements across all 17 `.r2.dev` assets (`Cache-Control: null`, `CF-Cache-Status: null`):
     - `showroom_images/DSC06721.JPG`: **10,125,312 B (9.66 MiB)**
     - `pallets/DSC06783.JPG`: **10,158,080 B (9.69 MiB)**
     - `pallets/DSC06764.JPG`: **9,928,704 B (9.47 MiB)**
     - `showroom_images/DSC06641.JPG`: **9,371,648 B (8.94 MiB)**
     - `pallets/IMG_5695.JPG`: **3,207,945 B (3.06 MiB)**
     - `showroom_images/IMG_5680.JPG`: **3,079,189 B (2.94 MiB)**
     - `showroom_images/IMG_5665.JPG`: **3,039,184 B (2.90 MiB)**
     - `showroom_images/IMG_5679.JPG`: **2,611,023 B (2.49 MiB)**
     - `showroom_images/IMG_5688.JPG`: **2,185,836 B (2.08 MiB)**
     - `showroom_images/IMG_5678.JPG`: **1,569,405 B (1.50 MiB)**
     - `pallets/8c18080c-...jpg` + 5 editorial JPEGs + Logo PNG: **1,539,240 B (1.47 MiB)**
   - **Impact:** A visitor who scrolls the homepage transfers up to **54.18 MiB** of uncached images (`15.18 MiB` already measured in CDP on a fast scroll-to-bottom).

3. **NEW-03 (`P1` / Origin Offload): `mbros-api` Sets CDN Cache Headers, But Direct `*.run.app` Origin Bypasses Cloudflare Edge:**
   - **Evidence:** `GET https://mbros-api-25150386328.asia-south1.run.app/public/catalog/categories` returns `cache-control: public, max-age=60, stale-while-revalidate=300` and `server: Google Frontend`.
   - **Impact:** Because requests go directly to Cloud Run instead of a Cloudflare-proxied domain (`api.mbrosveneers.com`), Cloudflare edge never caches public catalog responses across users.

4. **NEW-04 (`P2` / CSS): Invalid `hsl(oklch(1 0 0))` Variable Resolution in `src/index.css`:**
   - **Evidence:** [index.css](file:///c:/Projects/mbros-veneers-website/src/index.css#L20-L52) defines `--color-background: hsl(var(--background))` etc., while lines `190–257` redefine `--background: oklch(1 0 0)` (rescued only where `@theme inline` on lines `147–188` overrides `--color-*`).

5. **NEW-05 (`P2` / Redundant API Call & SEO Drift):**
   - Navigating `/catalogue` → `/veneers/:slug` triggers a redundant `GET /public/catalog/products?category=:slug` ([VeneerCategoryPage.tsx](file:///c:/Projects/mbros-veneers-website/src/VeneerCategoryPage.tsx#L62)) instead of reading the already-cached `/public/catalog/products` payload.
   - [index.html](file:///c:/Projects/mbros-veneers-website/index.html#L103-L105) references a non-existent `applyHomeSeo` function, and [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L1467-L1479) updates `og:description` without updating `meta[name="description"]`.
   - 7-day Cloud Run logs also recorded legacy hits to `/public/site-content` (`200`) and `/public/products` (`404`) from stale clients/crawlers.

6. **NEW-06 (`P2` / Deployment & Config Risk in New `functions/api/lead.ts`):**
   - [functions/api/lead.ts](file:///c:/Projects/mbros-veneers-website/functions/api/lead.ts#L42) sets `DEFAULT_FROM = 'M Bros Veneers <noreply@mbrosveneers.in>'` (`.in` domain rather than `.com`). Unless `RESEND_FROM` is explicitly configured in Cloudflare Pages or `mbrosveneers.in` is verified in Resend, `POST https://api.resend.com/emails` will fail and silently fall back to `{ ok: true, leadSaved: true, emailSent: false }`.
   - Also note [api.ts](file:///c:/Projects/mbros-veneers-website/src/catalog/api.ts#L176-L202) now calls `/api/lead`, which requires `API_URL` (or `VITE_API_URL`) and `RESEND_API_KEY` set in Cloudflare Pages runtime Environment Variables—and [App.tsx](file:///c:/Projects/mbros-veneers-website/src/App.tsx#L1456) passes `isCatalogue`/`isVeneerPage` through to client routing while `public/_redirects` (`/* /index.html 200`) does not intercept `POST /api/lead` on Cloudflare Pages.

---

## 3. Backend Architecture Review

### Source Access vs. Live Infrastructure Access
- **Workspace Repo Search:** Searched all repositories in `c:\Projects\` (`brahman_flutter`, `copenhagen`, `copenhagen-crm`, `erp-repo`, `erp_hc`, etc.). **None** contain the MONE backend (`public-project-share.ts`, `public-lead-verifier.ts`, `mbros-api`). Backend TypeScript source code remains **Inaccessible (Out-of-Repo)**.
- **Live GCP Access (`gcloud`, project `mbrosveneers` / `25150386328`):** Read-only `gcloud` inspection succeeded on the production GCP project, revealing the exact deployed Cloud Run service, Cloud Run Jobs, Cloud Scheduler triggers, enabled APIs, environment variable names, and 7-day production request telemetry.

### Observed Cloud Run Configuration (`mbros-api`, `asia-south1`, revision `mbros-api-00051-rp6`)
- **Compute & Scaling:** `cpu: 1000m`, `memory: 1Gi`, `containerConcurrency: 80`, `maxScale: 4`, `minScale` unset (**scale-to-zero = 0**), `startup-cpu-boost: true`, request-based CPU billing (`cpu-throttling` default), `timeoutSeconds: 300` (**5-minute request timeout** — overly permissive for public REST endpoints).
- **Scheduled Background Workloads:** Two Cloud Scheduler jobs trigger separate Cloud Run Jobs (not `mbros-api`):
  - `mbros-worker-hourly` (`0 * * * * Asia/Kolkata` → `mbros-worker:run`)
  - `mbros-notification-health-hourly` (`30 * * * * Etc/UTC` → `mbros-notification-health:run`)
- **External Integrations (Observed from `mbros-api` env var names, values not read):** Firebase Auth/FCM (`FIREBASE_PROJECT_ID`, `ENABLE_APP_CHECK`), Cloudflare R2 (`R2_BUCKET`, `R2_PUBLIC_BASE_URL`), Cloudflare Turnstile (`TURNSTILE_SITEVERIFY_URL`), Meta/Instagram Graph API (`META_APP_ID`, `INSTAGRAM_APP_ID`), Gemini (`GEMINI_API_KEY`, `AI_IMAGE_PROVIDER`), and Postgres (`DATABASE_URL`).
- **End-to-End Request Latencies Observed in Production Logs (7-day sample, 265 `/public/*` calls):**
  - **Cold start:** `1.648s` (`/public/catalog/categories`), `1.685s` (max 7-day `/public/*`), `1.268s` (`/public/project-share/...`).
  - **Warm:** `40–136ms` (`/public/catalog/categories`, `3,687 B`), `15–34ms` (`/public/catalog/products`, `10,301 B`), `202 Accepted` on `POST /public/leads` (confirming async/fast acceptance).

---

## 4. Database Review

- **Database Location:** `sqladmin.googleapis.com` is **disabled** on GCP project `mbrosveneers`, confirming `DATABASE_URL` points to an **external Postgres host** (e.g., Neon, Supabase, or Railway — exact provider, schema, indexes, and `EXPLAIN ANALYZE` plans are **Inaccessible / Out-of-Repo**).
- **Observable Public Read/Write Load:**
  - In 7 days, public website traffic generated **238** catalog reads (`126` `/categories` + `112` `/products`), **8** project-share reads, and **10** `POST /public/leads` writes (~1.4 writes/day).
  - Because `mbros-api` already returns `cache-control: public, max-age=60, stale-while-revalidate=300` on `/categories` and `/products`, putting Cloudflare Proxy in front of `mbros-api` (via `api.mbrosveneers.com`) shields the external Postgres database from repeated public catalog scans at zero backend code cost.
- **Unverified Backend Items Requiring Access to MONE Repo:** Contact phone uniqueness constraint/atomic `UPSERT` in `POST /public/leads`, index coverage on `leads`/`contacts`/`inventory_lots`, and connection pool sizing (`max` connections per Cloud Run instance × `maxScale: 4`).

---

## 5. Complete API Call Graph

| User Action | Requests Fired | Destination | Execution Mode | Duplicated? | Cacheable? | Eliminable? | Paid Infra Trigger? | Retry Risk |
|---|---|---|---|---|---|---|---|---|
| **Load `/` (or `/privacy`, `/terms`, `/support`)** | 1× `GET /public/catalog/categories` (`3.6 KiB`) + 2× `LOGO.PNG` (`367 KiB` ea) + Hero/Font/SwG assets | Cloud Run `mbros-api`, `.r2.dev`, Unsplash, Google Fonts, `news.google.com` | Parallel | **Yes** (`LOGO.PNG` 2×; `main.tsx` + `VeneerTypes` deduped in-tab) | Categories: `60s/300s` browser only (add CF edge); `.r2.dev`: uncached! | `/categories` eliminable on legal/shared routes; `publisher.js` & `Inter` eliminable | Wakes Cloud Run (`0→1`) on cold visits (free tier today) | Safe (idempotent GET) |
| **Scroll `/` to bottom** | Up to 17 `.r2.dev` JPGs (`~54 MiB` full scroll) + Turnstile `api.js` | `.r2.dev`, `assets.mbrosveneers.com`, `challenges.cloudflare.com` | Lazy on scroll | No | `.r2.dev` currently `null` (must move to `assets.mbrosveneers.com`) | No (must compress to WebP) | R2 Class B reads (free tier <10M/mo, `.r2.dev` rate-limit risk) | Safe |
| **Navigate to `/catalogue`** | 1× `GET /public/catalog/products` (`10.1 KiB`) + 1× `/categories` (cached in-tab) + product images + `81 KiB` 2%-opacity bg JPEG | `mbros-api`, `assets.mbrosveneers.com`, `.r2.dev` | Parallel | `/categories` deduped in-tab | Products: `60s/300s`; thumbs cached `1y` on `assets` | 2%-opacity JPEG eliminable; full-res grid imgs replaceable by `-thumb.webp` (13× smaller) | Same | Safe |
| **Navigate `/catalogue` → `/veneers/:slug`** | 1× `GET /public/catalog/products?category=:slug` + hero/grid images | `mbros-api`, `assets.mbrosveneers.com` | Parallel | **Yes** (if full `/products` already cached in-tab) | Yes (`60s/300s` + reuse full list) | Eliminable when full list cached | Same | Safe |
| **Load `/shared/:token`** | 1× `GET /public/project-share/:token` + **1× `GET /categories` (from `main.tsx`)** + `-thumb.webp` images | `mbros-api`, `assets.mbrosveneers.com` | Parallel | `/categories` is completely unused here | Board: **No** (revocation freshness); Thumbs: `1y` | `/categories` call 100% eliminable | Wakes Cloud Run | Safe |
| **Submit Lead (`Enquiry`, `Appointment`, `Contact`)** | *Live site today:* `POST /public/leads` → `api.emailjs.com`<br>*Updated working tree:* `POST /api/lead` (CF Pages Function) → `POST /public/leads` → `POST api.resend.com/emails` | Cloudflare Pages Function → `mbros-api` → Resend | **Sequential** (server-side) | **No** *(in updated working tree)* | No | EmailJS **already eliminated** in working tree | Resend free tier (3,000 emails/mo) + Cloud Run free tier | Medium (Turnstile still not reset on error/retry) |
| **Submit Lead (`/shared/:token`)** | 1× `POST /public/leads` (`202`) | `mbros-api` | Single | No | No | No | Cloud Run free tier | Medium (Turnstile not reset on error) |

---

## 6. Actual Resource Utilization (Measured via Headless Edge CDP)

Profiled on December 17, 2026 against live production `https://mbrosveneers.com/` and `https://mbrosveneers.com/catalogue` (Headless Edge `1440×900`, cache disabled, initial load + scroll to bottom):

| Metric | Live Home (`/`) | Live Catalogue (`/catalogue`) | Notes |
|---|---|---|---|
| **FCP / LCP** | **`772 ms` / `796 ms`** (`H1`) | **`816 ms` / `960 ms`** (`DIV`) | Desktop gigabit; mobile Slow 4G will be higher due to `195.46 KiB` gzip JS + `opacity: 0` hero animation |
| **CLS** | **`0.0008`** | **`0.0057`** | Excellent (`< 0.01`) |
| **DOMContentLoaded / Load** | `569 ms` / `1,714 ms` | `752 ms` / `752 ms` | Catalogue `img` lazy/async loaded post-fetch |
| **CDP Total Network Transfer** | **`16,142.6 KiB` (`15.76 MiB`)** | **`1,952.2 KiB` (`1.91 MiB`)** | Home scroll jumped directly to footer; full smooth scroll transfers up to **`~54 MiB`** of `.r2.dev` images |
| **Image Transfer** | **`15,179.0 KiB`** (21 requests) + `367.9 KiB` (`Other` favicon/preload) | **`991.8 KiB`** (10 requests) + `367.9 KiB` (`Other`) | Includes duplicate `367 KiB` logo PNG & `9.69 MiB` `DSC06783.JPG` |
| **JS Transfer (Encoded)** | **`465.6 KiB`** (12 scripts) | **`436.7 KiB`** (11 scripts) | `629.94 KiB` raw / `195.46 KiB` gzip app JS + Turnstile + `publisher.js` |
| **CSS / Font Transfer (Encoded)** | **`18.2 KiB`** CSS / **`103.6 KiB`** Fonts (3 files) | **`18.2 KiB`** CSS / **`119.1 KiB`** Fonts (4 files) | Fonts = Cormorant Garamond + Geist latin |
| **Main Thread Script / Task Duration** | `260 ms` / `924 ms` | `147 ms` / `334 ms` | — |
| **DOM Nodes / JS Heap Used** | `948` nodes / **`8.31 MiB`** (`13.25 MiB` total) | `362` nodes / **`6.79 MiB`** (`10.00 MiB` total) | Measured with 7 live products; scales linearly up to 100 |

---

## 7. Corrected Cost Projections & Re-Evaluation of Recommendations

### Corrected Cost Model (Based on Actual GCP Logs & Published Tier Limits)

*Measured baseline:* ~1,140 `/public/*` requests/month, ~43 leads/month (from 7-day logs = 265 `/public/*`, 10 leads).  
*Assumptions for projections:* 2.5 pageviews/visit; 1.5 sessions/DAU/day when active; 3% session→lead conversion; current `.r2.dev` uncached average **~18 MiB/session** vs optimized **~1.5 MiB/session** (92% reduction via WebP + custom domain).

| Traffic Tier | Monthly Pageviews | Public API Calls/Mo (Current → CF-Proxied `api.`) | Leads/Mo | Current Est. Cost/Mo | Optimized Est. Cost/Mo | Primary Cost / Failure Driver |
|---|---|---|---|---|---|---|
| **Current Baseline (~15 DAU)** | ~1,125 | ~1,140 → ~250 | ~43 | **\$0/mo** *(100% Free Tiers)* | **\$0/mo** | Poor UX (`54 MiB` `.r2.dev` JPEGs, `1.68s` cold boots), not cash |
| **100 DAU** | ~11,250 | ~11,400 → ~1,500 | ~135 | **\$0/mo** *(Live EmailJS near 200 cap; Resend in working tree = 3k free)* | **\$0/mo** | Live EmailJS spam/burst hits 200/mo cap until working tree deployed |
| **1,000 DAU** | ~112,500 | ~114,000 → ~8,000 | ~1,350 | **\$9–\$25/mo** *(Live EmailJS \$9–\$15 + DB/Run)* | **\$0–\$10/mo** | Live EmailJS paid tier + `.r2.dev` `429` throttling (~2.5 TB/mo uncached R2 reads!) |
| **10,000 DAU** | ~1.12M | ~1.14M → ~35,000 | ~13,500 | **\$42–\$150+/mo** | **\$5–\$30/mo** | Live EmailJS Business (\$42/mo) / Resend Pro (\$20/mo at >3k), `.r2.dev` failure, external DB/Cloud Run scaling |
| **100k Monthly Audience** | ~2.5M | ~2.5M → ~60,000 | ~30,000 | **\$100–\$300+/mo** | **\$10–\$50/mo** | Same |

### Challenge of Stage 1's 8 Architectural Recommendations

| # | Stage 1 Recommendation | Verdict | Critical Challenge & Simpler Alternative |
|---|---|---|---|
| 1 | Static catalogue JSON on R2 | **Overengineered / Reject for now** | `mbros-api` *already* sets `Cache-Control: public, max-age=60, stale-while-revalidate=300`. Simply CNAME-proxying `api.mbrosveneers.com` through Cloudflare with a Cache Rule gives shared CDN caching across India for **\$0** with **zero** R2 sync/invalidation complexity. |
| 2 | 15-min `localStorage` cache | **Unnecessary complexity** | Removing `fetchCatalogCategories()` from `main.tsx` + relying on the API's native 60s/300s SWR HTTP cache (plus `api.mbrosveneers.com` edge cache) keeps stock counts fresher without custom TTL invalidation bugs. |
| 3 | `React.lazy()` route splitting | **Necessary (extend to `ContactSection`)** | Simple, zero-infra change; must also defer `ContactSection` on scroll to keep `forms` (`89.83 KiB`) out of initial `/` load. |
| 4 | Remove `@emailjs/browser` | **Already implemented locally (deploy & configure Resend)** | Working tree moved email delivery to Cloudflare Pages Function `/api/lead` + Resend (`functions/api/lead.ts`). Verify `API_URL`, `RESEND_API_KEY`, and `RESEND_FROM` (`mbrosveneers.in` vs `.com`) in Cloudflare Pages before deploying. |
| 5 | Consolidate `.r2.dev` onto `assets.mbrosveneers.com` | **Essential (#1 Priority)** | Custom domain already exists (`CF-Cache-Status: HIT`); converts 54.18 MiB uncached `.r2.dev` traffic into edge-cached WebPs (`<2 MiB` total!). |
| 6 | Reduce bundled WebP sizes | **Necessary & Trivial** | Re-encode 12 `800×800` WebPs (`1.25 MiB`) to `400×400` (~320 KiB), or upload to `assets.mbrosveneers.com` and delete from repo. |
| 7 | Remove unused deps & 6 UI files | **Necessary & Zero Risk** | Cuts 412 prod packages, removes `.rdp-*` CSS bloat, and fixes critical dev `vite` vulns. |
| 8 | Drop `no-store` from `_headers` | **Necessary for `/` only** | `/catalogue` already uses `public, max-age=0, must-revalidate`. Dropping `no-store` on `/` restores bfcache cleanly; test any CSP carefully against Turnstile, GA4, R2, and Unsplash. |

---

## 8. Infrastructure Optimization Recommendations

1. **Front `mbros-api` with Cloudflare Proxy (`api.mbrosveneers.com`) + Cache Rule:** Cache `GET /public/catalog/*` at the Cloudflare edge using the API's existing `public, max-age=60, stale-while-revalidate=300` headers. Keeps `minScale: 0` (scale-to-zero) without subjecting every visitor to `1.68s` cold starts.
2. **Eliminate `.r2.dev` Completely:** Re-encode all 17 `.r2.dev` images (especially the four `9–10 MiB` DSLR JPEGs and `367 KiB` logo PNG) into `WebP` (max `1600px` hero / `800px` cards / `-thumb.webp`) and serve exclusively from `assets.mbrosveneers.com`.
3. **Tighten Cloud Run `timeoutSeconds`:** Reduce `mbros-api` `timeoutSeconds` from `300s` to `30s` (or `60s`) so stalled handlers cannot hold 1 vCPU / 1 GiB instances open for 5 minutes.
4. **Keep `minScale: 0`, `maxScale: 4`, `startup-cpu-boost: true`:** At ~1,140 public requests/month, keeping scale-to-zero is optimal; do **not** provision `minScale: 1` (would add unnecessary always-on Cloud Run spend) once Cloudflare edge caching handles `/public/catalog/*`.

---

## 9. Revised Severity and Priority Matrix

| Priority | IDs | Action |
|---|---|---|
| **P0 (Critical)** | **AUD-06, NEW-01, NEW-02** | Migrate & compress all 17 `.r2.dev` assets (**54.18 MiB**, uncached, duplicate 367 KiB logo download) to `assets.mbrosveneers.com` as WebP. |
| **P1 (High)** | **AUD-02, AUD-04, AUD-05, AUD-07, AUD-09, NEW-03** | Proxy `mbros-api` behind `api.mbrosveneers.com` CF cache; deploy `/api/lead` + Resend (`AUD-01` already resolved locally); add Turnstile reset + browser `AbortSignal.timeout()`; lazy-load routes/dialogs/`ContactSection`; use `thumbnailUrlFor()` on grids & delete `opacity-[0.02]` JPEG; pause off-screen `ShowroomGallery` & remove hero `opacity: 0`. |
| **P2 (Medium)** | **AUD-03, AUD-08, AUD-10, AUD-11, AUD-12, AUD-14, NEW-04, NEW-05, NEW-06** | Verify `RESEND_FROM` (`mbrosveneers.in` vs `.com`) & CF Pages env vars; remove `fetchCatalogCategories()` from `main.tsx`; move build deps to `devDependencies` & delete 6 unused UI files; clean `index.css`; drop `no-store` on `/`; fix tablet navbar (`md:`/`lg:`) & SPA links; sync `sitemap.xml`/`/veneers/burl` & clean `SharedProjectPage` `robots` meta; reuse cached `/products` in `VeneerCategoryPage`. |
| **P3 (Low)** | **AUD-13, AUD-15** | Remove `publisher.js` (if unused), dead Footer newsletter, `GEMINI_API_KEY` define, and cap Turnstile script poll retries. |

---

## 10. Recommended Implementation Sequence

1. **Step 1 — Media & CDN (Biggest Speed/Bandwidth Win, Zero Code Risk):** Convert all 17 `.r2.dev` assets to WebP (`<150 KiB` each; logo `<30 KiB`) on `assets.mbrosveneers.com` and update URLs in `index.html`, `App.tsx`, `Catalogue.tsx`, `VeneerCategoryPage.tsx` (removing the duplicate logo preload and `opacity-[0.02]` background JPEG).
2. **Step 2 — Deploy `/api/lead` + Edge Caching & Bootstrap:** Verify `RESEND_API_KEY`, `RESEND_FROM`, and `API_URL` in Cloudflare Pages before deploying the working-tree `functions/api/lead.ts` (`AUD-01`); map `api.mbrosveneers.com` via Cloudflare Proxy over `mbros-api` for `/public/catalog/*`; remove `fetchCatalogCategories()` from `src/main.tsx`; and add `AbortSignal.timeout()` to `src/catalog/api.ts`.
3. **Step 3 — Form Reliability:** Add Turnstile reset + unset-key fallback UI in `TurnstileWidget.tsx`.
4. **Step 4 — Bundle, CSS & UX Polish:** Implement `React.lazy()` (routes, dialogs, `ContactSection`), switch grids to `thumbnailUrlFor()`, fix `ShowroomGallery` `useInView` + hero `H1` `opacity`, resize/offload the 12 bundled `.webp`s, clean `package.json` / `components/ui/*` / `index.css`, fix tablet navbar + SPA links + `sitemap.xml` + `no-store` bfcache.

---

## 11. Remaining Access and Measurement Limitations

- **MONE Backend Source Code & External Postgres DB:** Not present in `c:\Projects\` (`mbros-api` source, SQL queries, indexes, `EXPLAIN ANALYZE`, connection pooling, and whether `POST /public/leads` already sends staff email notifications could not be directly verified).
- **Cloudflare Dashboard / Account Access:** `wrangler` OAuth token (`Mishraonecompany@gmail.com`, account `581996c8ac268eb71a54a2fd37718af2`) returned `Authentication error [code: 10000]` when querying Pages/R2 on accounts `c58a07c9dec4bfe6b29d75f14b0e4e50` and `87c242ca8e9ba14ae36f32eb1e640a3a`; Cloudflare dashboard Cache Rules, R2 bucket lifecycle policies, and Pages build settings could not be inspected.
- **Mobile Slow-4G Lighthouse Score:** Headless Edge CDP profiling was measured on desktop `1440×900` over local broadband; exact mobile Slow-4G LCP/INP figures remain unmeasured.
