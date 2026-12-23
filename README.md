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

Double-click **`tag-artworks.bat`** (or run `pnpm tag-artworks`) to open a local tagging app (`127.0.0.1` only — never deployed):

- Drag & drop images (or use **+ Agregar archivos**) to copy them into `artworks-src/`.
- Set title, date (newest artworks are shown first in Gallery/Fanarts), toggle tags, and mark fanarts with the author field (empty = Gallery, filled = Fanarts). Imported files keep their original modified date automatically; you can override the date per artwork.
- Create new tags on the fly (e.g. `Renamon`); they are saved in `src/api/data/tags.json`, remain available for future artworks, and automatically appear as gallery filters once used.
- **Upload to R2** runs the upload pipeline from the app and updates `src/api/artworks.generated.json`. Every uploaded `thumb`/`full` WebP gets a baked-in diagonal **DEVAMON** watermark (source PNGs stay untouched); R2 keys live under the versioned `v2/` prefix.
- **Publicar cambios** (commit + push) appears enabled after uploading or editing tags: stages only `src/api/artworks.generated.json` and `src/api/data/tags.json`, commits and pushes to `main` (Cloudflare deploys in ~1 min). No need to use git manually.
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
