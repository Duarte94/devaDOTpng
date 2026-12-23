# devaDOTpng

Deva.png official portfolio site — [https://devamon.com.ar](https://devamon.com.ar)

React 19 + TypeScript + Vite + Tailwind CSS v4, deployed on Cloudflare Workers with a same-origin `/api` Worker and artwork hosted on Cloudflare R2.

## Setup

```bash
pnpm install
pnpm dev      # Start dev server with HMR (API served by the dev mock adapter)
pnpm build    # TypeScript check + production build
pnpm preview  # Preview production build locally
pnpm lint     # Run oxlint
```

To test the production build together with the real `/api` Worker locally:

```bash
pnpm build
corepack pnpm exec wrangler dev
```

## Artworks

### GUI to tag artworks (recommended)

Double-click **`tag-artworks.bat`** (or run `pnpm tag-artworks`) to open the local panel **“Panel de Deva.png”** (`127.0.0.1` only — never deployed):

- **Galería / Fanarts / Waitlist tabs**: separate sections in the top bar. New artwork files inherit the active artwork tab's type.
- **Gallery**: drag & drop images (or **+ Agregar archivos**) to copy them into `artworks-src/`. Set title, date (newest artworks are shown first), toggle tags, and create new tags on the fly (persisted in `src/api/data/tags.json`; they appear as gallery filters once used). Gallery artworks get the baked-in diagonal **DEVAMON** watermark.
- **Fanarts**: copy an image from the original post (`clic derecho → Copiar imagen`), switch to the **Fanarts** tab and press **Ctrl+V** (or **Pegar imagen**). Fill **Autor/a** and the **Link de la publicación original**: the author name becomes a clickable link to that post on the site. Fanarts are uploaded **without watermark**.
- **Upload to R2** runs the upload pipeline from the app and updates `src/api/artworks.generated.json`; R2 keys live under the versioned `v2/` prefix.
- **Waitlist tab**: edit commission status (`OPEN` / `WAITLIST` / `CLOSED`), available slots and total, and the people list (name + one of `Waiting`, `Accepted`, `Ongoing`, `Finished`, `Refunded`, `Cancelled`, reorder ↑/↓, remove, add). Saved to `src/api/data/waitlist.json`; Home displays every entry with its colored status badge. Hero/Commissions CTA follows the global status (`Request now` / `Join waitlist` / disabled `Commissions closed`).
- **Publicar cambios** (commit + push) appears enabled after uploading, editing tags or editing the waitlist: stages only `src/api/artworks.generated.json`, `src/api/data/tags.json` and `src/api/data/waitlist.json`, commits and pushes to `main` (Cloudflare deploys in ~1 min). No need to use git manually.
- Gallery/lightbox artwork images block right-click, drag and mobile long-press (deterrent only; the watermark is the real protection).
- Artworks tagged `nsfw` are uploaded/stored but excluded from the public gallery and fanarts APIs.

After uploading, commit and push the updated manifest and tags catalog. See `docs/upload-artworks.md` for the CLI pipeline.

### Manual / CLI upload

Raw artwork lives in `artworks-src/` (gitignored). Copy `.env.example` to `.env`, fill in the R2 credentials, then run:

```bash
pnpm upload-artworks
```

This generates WebP thumb/full variants, uploads them to R2 (`cdn.devamon.com.ar`) and updates `src/api/artworks.generated.json`. Commit that manifest. See `docs/upload-artworks.md` for details.

## Docs

- [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) — project status, pending items and roadmap
- [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md) — architecture and data flow
- [docs/upload-artworks.md](docs/upload-artworks.md) — R2 artwork pipeline
