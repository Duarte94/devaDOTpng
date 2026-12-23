# devaDOTpng — Agent Guide

Static artist portfolio site for **Deva.png** (commission artist).

## Stack

React 19 + TypeScript + Vite + Tailwind CSS v4. react-router-dom v7 for SPA navigation.

## Commands

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Start dev server with HMR |
| `pnpm build` | TypeScript check + Vite production build to `dist/` |
| `pnpm preview` | Preview production build locally |
| `pnpm lint` | Run oxlint |
| `pnpm brand-assets` | Regenerate favicon/app icons (mascot `src/assets/deva-mascot.png`) + OG image in `public/` |

## Pages / Routes

| Route | Component | Notes |
|-------|-----------|-------|
| `/` | `Home.tsx` | Hero + about + promos + waitlist |
| `/gallery` | `Gallery.tsx` | Gallery grid + pagination |
| `/commissions` | `Commissions.tsx` | TOS modal + price cards |
| `/fanarts` | `Fanarts.tsx` | Fanart grid + pagination |
| `/nsfw` | `Nsfw.tsx` | Patreon tiers + join link |
| `/terms` | `Terms.tsx` | Terms of Service page |
| `*` | `NotFound.tsx` | 404 fallback |

## Key files

- `src/App.tsx` — React Router layout with `<Navbar />` + `<Footer />`
- `src/components/` — shared components (Navbar, Footer, Hero, ToSModal, CommissionCard, PatreonCard, Pagination)
- `src/pages/` — route page components
- `src/index.css` — Tailwind import + global styles
- `public/` — `favicon-32x32.png` (mascot), apple-touch icon, icon-192/512, `og-image.png`, `site.webmanifest`, `robots.txt`, `sitemap.xml`

## CI / Deploy

- **Deploy: Cloudflare Workers with a real `/api` Worker** — `https://devamon.com.ar` (Custom Domain; `www.devamon.com.ar` 301-redirects to the apex). Push to `main` → production deploy; branches/PRs → preview builds. Build command `pnpm build`, deploy command `npx wrangler deploy`, build vars `PNPM_VERSION=9.15.9` and `NODE_VERSION=22` (the build image does not detect pnpm from the lockfile or `packageManager`).
- Repo config lives in `wrangler.jsonc` (`main: src/worker.ts`, `assets.directory: ./dist`, `not_found_handling: "single-page-application"` — SPA routing for `BrowserRouter`; never add a `404.html`, `assets.run_worker_first: ["/api/*"]` so only `/api/*` invokes the Worker). Manual deploy: `pnpm deploy`. `pnpm-lock.yaml` is committed for reproducible builds.
- Data in production: `src/worker.ts` serves `/api/gallery`, `/api/fanarts`, `/api/commissions/prices`, `/api/commissions/extras`, `/api/patreon/tiers` and `/api/waitlist` from shared JSON/TS modules in `src/api/data/` + `src/api/data.ts` and `src/api/paginate.ts`. The client (`src/api/queries.ts`) uses the axios mock adapter **only in dev** (`import.meta.env.DEV`, dynamic import) and calls the real Worker API in production. Waitlist entries/status live in `src/api/data/waitlist.json` (edit + deploy to update).
- The legacy `.github/workflows/static.yml` (GitHub Pages deploy) was deleted and GitHub Pages is disabled in the repo settings.

## Image Hosting

High-resolution artwork is hosted on **Cloudflare R2** (S3-compatible, free egress), served through Cloudflare CDN at `https://cdn.devamon.com.ar`. Site chrome (hero, banners, logo) remains bundled in the repo. R2 is set up: bucket `deva-artworks`, public custom domain `cdn.devamon.com.ar`, and an Object Read & Write API token stored in local `.env` (gitignored). The `r2.dev` public URL is disabled.

**Content protection:**
- `upload-artworks.mjs` bakes a diagonal `DEVAMON` watermark (via `sharp` SVG composite) into both `thumb` and `full` WebP variants of **Gallery** artworks only; **Fanarts** (`kind: "fanart"` or `username`) are encoded **without watermark**. Keys use the `v2/` prefix (`v2/thumb-*.webp`, `v2/full-*.webp`). Bump `KEY_PREFIX` to force a re-encode/re-upload of all artworks. Manifests pass through `kind`, `username` and `sourceUrl` (fanart credit link).
- Frontend: artwork images in `ArtworkGrid`/`Lightbox` block context menu, drag and mobile callout (`.protected-art` in `src/index.css`) — deterrent only.
- Cloudflare zone `devamon.com.ar`: WAF custom rule `CDN hotlink protection` blocks `cdn.devamon.com.ar` requests unless `Referer` is `devamon.com.ar` (allows localhost/127.0.0.1 for local tests); Response Header Transform Rule `CDN X-Robots-Tag header` sets `X-Robots-Tag: noai, noimageai, noimageindex`; AI Crawl Control blocks Training and Agents (Search allowed); Bot Fight Mode and AI Labyrinth enabled. `public/robots.txt` disallows common AI crawlers.
- Direct CDN URLs opened without a site Referer return 403 by design (the site itself loads images with the proper Referer).

### Upload workflow

**GUI / panel (recommended):** double-click `tag-artworks.bat` (or `pnpm tag-artworks`) → **Galería** tab: drag & drop artworks, set titles/tags/date (newest first), add new tags (persisted in `src/api/data/tags.json`), click **Subir a R2**, then **Publicar cambios**. **Fanarts** tab: copy an image from the original post (`Copiar imagen`), press **Ctrl+V** (or **Pegar imagen**), fill **Autor/a** + **Link de la publicación original** (`sourceUrl`; clickable author link on the site) and tags (including `NSFW`; `nsfw` artworks are uploaded to R2 but hidden from public APIs). Fanarts are encoded **without watermark**. **Waitlist** tab: global `OPEN/WAITLIST/CLOSED`, slots/total and entries `{ name, status }` (`waiting`, `accepted`, `ongoing`, `finished`, `refunded`, `cancelled`) saved to `src/api/data/waitlist.json`; Home shows all entries with colored status badges and Hero/Commissions CTA follows the global status. Upload pipeline + git publish use `GET /api/git-status` and `POST /api/publish` (stages `artworks.generated.json`, `tags.json`, `waitlist.json`). Dates come from the manifest `date` (`YYYY-MM-DD`) or the source file mtime; imports preserve the original `lastModified`.

**CLI:**
1. Add your raw artwork PNGs to `artworks-src/` (gitignored).
2. (Optional) Add `artworks-src/manifest.json` with metadata:
   ```json
   [{ "file": "portrait-1.png", "title": "Portrait 1", "tags": ["headshot", "oc"] }]
   ```
3. Ensure `.env` has the R2 credentials set (see `.env.example`).
4. Run `pnpm upload-artworks`.
   - The script generates **thumb** (512w WebP) and **full** (1600w WebP) variants via `sharp`.
   - Skips files already on R2 (idempotent).
   - Writes the artwork manifest to `src/api/artworks.generated.json`.
5. Commit the updated `artworks.generated.json` (it's checked in — served by the mock layer in dev/prod, and by the Worker API if that optional migration happens).
6. Browse the gallery to verify.

## Style notes

- Tailwind utility classes with arbitrary values for pixel-perfect spacing (`w-[182px]`, `h-[72px]`, etc.)
- Font: REM from Google Fonts (imported in `index.html`)
- Icons: Font Awesome 6 (loaded via CDN link in `index.html` — `https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css`)
- Color palette: `#52D0D0` (cyan), `#7154D6` (purple), black background, white text
