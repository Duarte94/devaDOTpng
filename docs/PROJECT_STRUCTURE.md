# Project Structure

> Repository: **devaDOTpng** — static artist-commission portfolio for "Deva.png".

## Overview / Stack

- **Framework:** React 19 + TypeScript (~6.0.2), bundled with **Vite 8**.
- **Routing:** `react-router-dom` v7 (`BrowserRouter`, SPA).
- **Styling:** Tailwind CSS v4 (via `@tailwindcss/vite` 4.1.6, no separate config file — theme tokens live in `src/index.css`).
- **Animation:** `framer-motion` 12 (`MotionConfig reducedMotion="user"`).
- **Data layer:** `axios` 1.18 client → same-origin `/api/*` served by the Cloudflare Worker (`src/worker.ts`). `axios-mock-adapter` 2.1 is used **only in dev** (dynamic import gated by `import.meta.env.DEV`) for offline HMR without `wrangler dev`.
- **Image pipeline (build-time script):** `sharp` 0.35 + `@aws-sdk/client-s3` — uploads artwork to Cloudflare R2.
- **Lint/typecheck:** `oxlint` + `tsc -b` (via `pnpm build`).
- **Deploy:** **Cloudflare Workers** (static assets + `/api` Worker) via **Workers Builds** (Git integration) — live at `https://devamon.com.ar` (Custom Domain; `www` 301 → apex); build command `pnpm build`, deploy command `npx wrangler deploy`, build vars `PNPM_VERSION=9.15.9` + `NODE_VERSION=22`. Repo config in `wrangler.jsonc` (`main: src/worker.ts`, assets + SPA fallback, `run_worker_first: ["/api/*"]`) and `pnpm deploy` for manual deploys. See `docs/PROJECT_STATUS.md` P2-6.

## Directory Layout

```
devaDOTpng/
├── index.html                  # HTML shell: SEO/social meta + icons; loads REM font (Google) + Font Awesome 6.5.2 (CDN)
├── package.json                # Scripts: dev, build, lint, preview, test, deploy, brand-assets, upload-artworks
├── vite.config.ts              # react + tailwind plugins; base '/'; '/api' dev proxy → :3000
├── .env                        # local overrides (gitignored): VITE_API_URL + R2 credentials for the upload script
├── .env.example                # documented env template (committed)
├── .gitignore                  # ignores .env*, artworks-src/, node_modules, dist, scripts/.cache
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── AGENTS.md / README.md / LICENSE
├── docs/
│   ├── PROJECT_STRUCTURE.md    # this file
│   ├── PROJECT_STATUS.md       # Diagnóstico, pendientes y roadmap (deploy en CF Workers)
│   └── upload-artworks.md      # Full guide to the R2 upload pipeline
├── scripts/
│   ├── generate-brand-assets.mjs  # favicon/app icons from deva-mascot.png + OG image from devasign.svg
│   ├── tag-artworks.mjs        # Local panel server (127.0.0.1): artworks, fanarts, waitlist, publish (git)
│   ├── tagger/                 # GUI assets for tag-artworks.mjs (index.html, app.js, style.css)
│   └── upload-artworks.mjs     # Generates WebP variants, uploads to R2, writes manifest
├── tag-artworks.bat            # Windows launcher for the tagging GUI
├── public/                     # favicon-32x32, apple-touch-icon, icon-192/512, og-image, site.webmanifest, robots.txt, sitemap.xml
├── wrangler.jsonc              # Worker config: main src/worker.ts + assets from ./dist + SPA fallback + run_worker_first /api/*
└── src/
    ├── main.tsx                # React root mount + StrictMode
    ├── App.tsx                 # Router layout shell: Background / Navbar / Routes / Footer
    ├── worker.ts               # Cloudflare Worker: serves /api/* from shared data, delegates the rest to assets
    ├── index.css               # Tailwind import, @theme tokens, .glass utilities, base resets
    ├── api/                    # Data layer (see Data Flow)
    │   ├── types.ts            # ArtworkItem, PriceTier, PriceCategory, PatreonTier, CommissionStatus/EntryStatus, WaitlistEntry, WaitlistResponse, Paginated<T>
    │   ├── client.ts           # Axios instance (baseURL from VITE_API_URL)
    │   ├── data.ts             # Shared typed data (artworks manifest + JSON data files)
    │   ├── data/               # Single source of truth: prices.json, extras.json, patreon-tiers.json, waitlist.json, tags.json
    │   ├── paginate.ts         # Shared pagination/tag filtering helper (+ paginate.test.ts)
    │   ├── setupMock.ts        # axios-mock-adapter registration (dev-only, dynamically imported)
    │   ├── mockData.ts         # Dev mock data: shared data + inline sample seed when the manifest is empty
    │   ├── queries.ts          # Typed fetchers (real /api in prod, mocked in dev)
    │   ├── worker.test.ts      # Worker endpoint unit tests
    │   └── artworks.generated.json   # R2 manifest (committed; currently [])
    ├── assets/                 # Bundled site-chrome images (hero banners, promo banners, commission examples, logo)
    ├── components/             # Navbar, Footer, Hero, Background, ToSModal, CommissionCard, PatreonCard
    │   └── ui/                 # ArtworkGrid, Badge, Button, FilterBar, GlassCard, Lightbox, Pagination, QueryError, SectionTitle
    ├── constants/
    │   ├── links.ts            # Centralized external URLs (Patreon, Trello, request form, socials)
    │   └── tags.ts             # ALL_TAGS + tagLabels
    ├── content/
    │   └── tos.tsx             # Terms-of-Service section content (ReactNode)
    ├── hooks/
    │   ├── useQuery.ts         # Generic data-fetching hook (data / loading / error)
    │   ├── useFocusTrap.ts     # Tab-focus trapping for modals/drawers
    │   └── useMobile.ts        # Media-query hook (breakpoint 768px)
    ├── lib/
    │   ├── scroll.ts           # scrollMainToTop() helper
    │   └── slug.ts             # slugify() helper for DOM ids (+ slug.test.ts)
    └── pages/                  # Home, Gallery, Commissions, Fanarts, Nsfw, Terms, NotFound
```

## Routing & Pages

Defined in `src/App.tsx` (all wrapped in `<MotionConfig>` and a `bg-black` flex column with `<Background/>` behind and `<Navbar/>`/`<Footer/>` around `<Routes>`). The scroll container is the element with `id="main-scroll"`.

| Route | Component | Notes |
|-------|-----------|-------|
| `/` | `pages/Home.tsx` | `Hero` + about `GlassCard` + commission/patreon promo cards + waitlist (fetched via `useQuery(fetchWaitlist)`) |
| `/gallery` | `pages/Gallery.tsx` | `SectionTitle` + `FilterBar` (tag filter) + `ArtworkGrid` + `Pagination` + `Lightbox` |
| `/commissions` | `pages/Commissions.tsx` | `ToSModal` (accept gate) + request buttons + price list via `fetchPrices` |
| `/fanarts` | `pages/Fanarts.tsx` | Intro `GlassCard` (#DevamonArt) + `ArtworkGrid` + `Pagination` + `Lightbox` |
| `/nsfw` | `pages/Nsfw.tsx` | Patreon tier explainer + `PatreonCard` grid via `fetchPatreonTiers` + "Join Now" button |
| `/terms` | `pages/Terms.tsx` | Renders `tosSections` from `content/tos.tsx` in `GlassCard`s (no API call) |
| `*` | `pages/NotFound.tsx` | 404 fallback with link home |

## Data Flow

### `src/api/` layer

- **`types.ts`** — Shared interfaces:
  - `ArtworkItem` — `id`, `title`, `image` (required) + optional `thumb`, `tags`, `username`, `sourceUrl` (fanart credit link), `kind` (`gallery` | `fanart`; legacy `username` entries count as fanart), `date` (`YYYY-MM-DD`), `width`, `height`. Public gallery/fanart lists are sorted newest first (`sortArtworksNewestFirst` in `data.ts`; undated items go last); `isFanartArtwork` in `data.ts` routes between `/api/gallery` and `/api/fanarts`.
  - `CommissionStatus` (`open | closed | waitlist`), `CommissionEntryStatus` (`waiting | accepted | ongoing | finished | refunded | cancelled`), `WaitlistEntry` (`{name, status}`), `WaitlistResponse` (`{status, slots, total, entries}`), and `Paginated<T>` (`{items, total, page, perPage}`).
- **`client.ts`** — Single `axios` instance with `baseURL: import.meta.env.VITE_API_URL ?? '/api'`.
- **`data/` + `data.ts`** — Single source of truth shared by the Worker and dev mocks: `prices.json`, `extras.json`, `patreon-tiers.json`, `waitlist.json` (`{status, slots, total, entries: [{name, status}]}`, editable from the panel's Waitlist tab) and `artworks.generated.json`. `galleryArtworks`/`fanartArtworks` route via `isFanartArtwork` and hide `nsfw`.
- **`paginate.ts`** — Shared page/perPage slicing and tag filtering used by both `src/worker.ts` and `setupMock.ts`.
- **`setupMock.ts`** — Dev-only `axios-mock-adapter` (`delayResponse: 400`) using the same helpers. Endpoints: `GET /gallery` (`page`, `perPage`, `tags` CSV), `GET /fanarts`, `GET /commissions/prices`, `GET /commissions/extras`, `GET /patreon/tiers`, `GET /waitlist`.
- **`mockData.ts`** — Dev-only mock payloads: shared data + inline `sampleGallery`/`sampleFanarts` SVG placeholders when the real manifest is empty (so `pnpm dev` works without R2 uploads).
- **`queries.ts`** — Dynamically imports `./setupMock` only when `import.meta.env.DEV` (code-split out of production); every fetcher accepts an optional `AbortSignal` and calls the same-origin `/api/*` endpoints in production.

### `useQuery` hook (`src/hooks/useQuery.ts`)

Generic `useQuery<T>(queryFn, deps)` returning `{ data, loading, error, retry }`. Passes an `AbortSignal` to the fetcher and aborts on unmount/dep change, normalizes errors into friendly messages, and exposes `retry()`.

### Mock vs real backend gating

- **Dev (`pnpm dev`):** `queries.ts` lazily imports `setupMock` when `import.meta.env.DEV` is true, so the mock adapter serves `/api/*` in the browser with no backend needed. `VITE_USE_MOCKS` no longer exists.
- **Production (`pnpm build` + `wrangler deploy`):** the dynamic import is tree-shaken out of the client bundle; the browser calls the real same-origin `/api/*` endpoints served by `src/worker.ts` (`assets.run_worker_first: ["/api/*"]` in `wrangler.jsonc`). Static assets never invoke the Worker.
- **Local production-like check:** `pnpm build` then `corepack pnpm exec wrangler dev`.
- **Data updates:** edit JSON files in `src/api/data/` (or re-run the upload script for artworks) and push to `main`; Workers Builds deploys the updated API.

## Components

**Top-level (`src/components/`):**
- **`Navbar.tsx`** — Sticky `glass-strong` bar. Logo `devasign.svg` (bundled). Desktop: nav links + Discord/Instagram/X buttons. Mobile (`useMobile`): hamburger → slide-in `role="dialog"` drawer with `useFocusTrap`, Escape-to-close, focus management.
- **`Footer.tsx`** — Centered links (Home/Gallery/Patreon/Terms), logo, dynamically generated copyright year.
- **`Hero.tsx`** — Bundled responsive `<picture>` (hero-512/768/1024/1920 in `.png` + `.webp`), dark gradient overlay, `hero-invite.png` + primary `Button` → `/commissions`. Entrance animation via `framer-motion`.
- **`Background.tsx`** — Fixed, pointer-events-none layer of blurred cyan/purple radial-gradient blobs behind all content.
- **`ToSModal.tsx`** — Checkbox + modal showing `tosSections`; "Accept" sets the parent's `accepted` state. Uses `useFocusTrap`.
- **`CommissionCard.tsx`** — Expandable `glass` card (animated height) showing preview image + price rows.
- **`PatreonCard.tsx`** — Tier card; `highlighted` variant gets cyan border/glow + cyan text.

**UI primitives (`src/components/ui/`):**
- **`ArtworkGrid.tsx`** — tile = accessible `<button>` opening the lightbox + sibling author `<a>` for fanarts (links to `sourceUrl` when present, `target="_blank"`), tags/title overlay, `protected-art` right-click/drag protection. Renders `art.thumb || art.image`; opens a `Lightbox` on click/Enter/Space.
- **`Badge.tsx`** — Pill tag; `variant` = `cyan` | `purple` | `white` | `red`.
- **`Button.tsx`** — `variant` = `primary` | `secondary` | `ghost`; renders `<Link>` if `to`, `<a>` if `href` (supports `rel`, `target`), else `<button>`; supports `disabled`.
- **`FilterBar.tsx`** — Toggle chips for the active tag set; labels via `tagLabels` import.
- **`GlassCard.tsx`** — Thin wrapper applying the `.glass` class.
- **`Lightbox.tsx`** — Focus-trapped full-screen image overlay with caption (title + author; author is a link to `sourceUrl` when present), prev/next navigation (buttons + ←/→ keys, wrapping), Escape to close and scroll lock on `#main-scroll`.
- **`Pagination.tsx`** — First/Prev/`current/total`/Next/Last controls.
- **`SectionTitle.tsx`** — Heading prefixed with cyan `// ` (renders `h1`/`h2`/`h3`).
- **`QueryError.tsx`** — Shared error message with a "Try again" retry button, used by pages when `useQuery` fails.

## Image Strategy

Two distinct sources:

1. **Bundled site-chrome assets** (`src/assets/`, committed to repo):
   - `hero-512/768/1024/1920.png` + `.webp`, `hero-invite.png` (used by `Hero`).
   - `commission-banner.png`, `patreon-banner.png` (used by `Home`).
   - `commission-headshot.webp`, `commission-half-body.webp`, `commission-full-body.webp` (example images per category in `Commissions`).
   - `deva-mascot.png` (mascot source for `pnpm brand-assets` → favicon and app icons).
   - `devasign.svg` (logo in `Navbar`/`Footer`; wordmark source for the OG image).
2. **R2-hosted artwork** (gallery + fanart only): high-res images live on Cloudflare R2, served via Cloudflare CDN at `https://cdn.devamon.com.ar`. Only the manifest is committed.

### Upload pipeline (`scripts/upload-artworks.mjs`)
- Reads raw images recursively from `artworks-src/` (gitignored; supported: png/jpg/jpeg/webp/avif/tiff).
- Optional `artworks-src/manifest.json` array maps `{file, kind?, title?, tags?, username?, sourceUrl?, date?}`; `kind: "fanart"` / `username` routes the item to **fanarts** vs **gallery**.
- For each image, `sharp` produces **thumb** (512w, q80) and **full** (1600w, q90) WebP variants; Gallery artworks get the baked-in diagonal `DEVAMON` watermark (SVG pattern composite), Fanarts (`kind: "fanart"` or `username`) are encoded without watermark. Entries carry `kind`, `username` and `sourceUrl` for fanarts.
- Uploads both to R2 under the versioned `v2/` prefix (`v2/thumb-<slug>.webp` / `v2/full-<slug>.webp`) with `Cache-Control: public, max-age=31536000, immutable`; idempotent (skips if both already exist via `HeadObjectCommand`). Bump `KEY_PREFIX` in `upload-artworks.mjs` to force reprocessing all images.
- Writes `src/api/artworks.generated.json` (committed; currently 22 gallery artworks + any future fanarts).

### Manifest entry shape
```json
{ "id": "...", "title": "...", "image": "<CDN>/v2/full-….webp",
  "thumb": "<CDN>/v2/thumb-….webp", "tags": ["..."], "username": "...",
  "date": "2026-10-07", "width": 1920, "height": 2560 }
```

## Styling

- **Tailwind v4** with tokens declared in `src/index.css`:
  ```css
  @theme { --color-cyan: #52D0D0; --color-purple: #7154D6; }
  ```
- **Base resets:** `html, body { height:100%; overflow:hidden; background:black; font-family:'REM' }`. Global `.glass` / `.glass-strong` backdrop-blur utilities; `:focus-visible` cyan outline.
- **Global typography:** `App.tsx` root applies `font-['REM'] uppercase tracking-wide leading-none` — the entire site renders in uppercase.
- **Fonts:** REM loaded from Google Fonts (`index.html`); **Font Awesome 6.5.2** from cdnjs (`index.html`).
- **Theme:** Dark-only (black background) — no light/dark/system toggle.

## Deploy (Cloudflare Workers — live)

- **Hosting**: static-assets Worker `devadotpng`, deployed by **Workers Builds** (Git integration) — push to `main` → production (`https://devamon.com.ar`), branches/PRs → preview builds. Build vars: `PNPM_VERSION=9.15.9`, `NODE_VERSION=22` (the build image does not detect them from the repo).
- **Repo config**: `wrangler.jsonc` — `assets.directory: ./dist` + `not_found_handling: "single-page-application"` (SPA fallback for `BrowserRouter`; never add a `404.html`). Manual deploy: `pnpm deploy` (build + `wrangler deploy`); `pnpm-lock.yaml` committed for reproducible builds.
- **Active `/api` Worker:** `src/worker.ts` (bundled by `wrangler deploy`) + `assets.run_worker_first: ["/api/*"]`; static requests never invoke the Worker. Endpoints: `/api/gallery`, `/api/fanarts`, `/api/tags`, `/api/commissions/prices`, `/api/commissions/extras`, `/api/patreon/tiers`, `/api/waitlist`; unknown `/api/*` → 404 JSON, non-GET → 405. Artworks tagged `nsfw` are filtered out of the public gallery/fanarts/tags data (`HIDDEN_PUBLIC_TAGS` in `src/api/data.ts`).

### Tag catalog & tagging GUI

- `src/api/data/tags.json` is the committed tag catalog (`{id,label}` ordered); `src/constants/tags.ts` derives `ALL_TAGS`/`tagLabels` from it. Custom tags added in the local GUI are appended there and become gallery filter chips automatically via `GET /api/tags` (tags present on public gallery artworks, catalog order).
- `scripts/tag-artworks.mjs` + `scripts/tagger/` serve the local **Panel de Deva.png** (`tag-artworks.bat` / `pnpm tag-artworks`): **Galería / Fanarts / Waitlist** tabs. Artwork tabs scan `artworks-src/`, import dropped/pasted-from-clipboard files (`kind` preserved; fanart imports stamp `kind: "fanart"`), edit `artworks-src/manifest.json` (title, tags, `username`, `sourceUrl`, date), generate cached previews with `sharp`, and run `scripts/upload-artworks.mjs` on demand. **Waitlist** tab edits `src/api/data/waitlist.json` (`GET/POST /api/waitlist`: global `open|waitlist|closed`, slots, total, entries with `waiting|accepted|ongoing|finished|refunded|cancelled`). **Publicar cambios** (`GET /api/git-status`, `POST /api/publish`) git-adds only `src/api/artworks.generated.json`, `src/api/data/tags.json` and `src/api/data/waitlist.json`, commits and pushes to `main`. Home shows waitlist entries with status badges; Hero/Commissions CTA follows the global status (`Request now` / `Join waitlist` / disabled `Commissions closed`).
- **Custom domain**: `devamon.com.ar` attached as a **Custom Domain** of the Worker (Cloudflare manages the proxied DNS record). `www.devamon.com.ar` uses a proxied placeholder record + a **Redirect Rule** (`http.host eq "www.devamon.com.ar"` → 301 `https://devamon.com.ar` + path). No `CNAME` file in the repo; `vite.config.ts` keeps `base: '/'`. `og:url`, `canonical`, `sitemap.xml` and `robots.txt` point to the apex.
- **Legacy**: `.github/workflows/static.yml` (GitHub Pages deploy) was deleted and GitHub Pages is disabled in the repo settings.

## Env / Secrets

`.env.example` (committed; `.env` and `.env.*` are gitignored except `.env.example`):

```
VITE_API_URL=/api
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=deva-artworks
CDN_BASE_URL=https://cdn.devamon.com.ar
```

- `VITE_*` vars are inlined into the client bundle.
- `R2_*` vars are script-only (never exposed to the browser), required by `upload-artworks.mjs`.
- `.gitignore` also excludes `artworks-src/`, `scripts/.cache/`, `node_modules`, `dist`.

## Shared Utilities / Constants

- **`src/constants/tags.ts`** — `ALL_TAGS` (`headshot`, `halfbody`, `fullbody`, `oc`, `fanart`, `furry`) and `tagLabels` (slug → display label), consumed by `FilterBar` and `Gallery`.
- **`src/constants/links.ts`** — `LINKS` (Patreon, Trello board, Google request form, Discord, Instagram, X), consumed by `Navbar`, `Footer`, `Home`, `Commissions`, `Nsfw`.
- **`src/content/tos.tsx`** — `tosSections: TosSection[]` (title + `ReactNode` content), used by `ToSModal` and `Terms`.
- **`src/lib/scroll.ts`** — `scrollMainToTop(behavior='smooth')` scrolls the `#main-scroll` container.
- **`src/lib/slug.ts`** — `slugify(value)` for safe DOM ids (e.g. `CommissionCard`).
- **`src/hooks/useFocusTrap.ts`** — Generic `useFocusTrap<T extends HTMLElement>(active)` returning `containerRef` + `handleKeyDown` for trapping Tab focus inside modals/drawers.
- **`src/hooks/useMobile.ts`** — `useMobile()` via `matchMedia('(max-width: 767px)')`.
