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

Raw artwork lives in `artworks-src/` (gitignored). Copy `.env.example` to `.env`, fill in the R2 credentials, then run:

```bash
pnpm upload-artworks
```

This generates WebP thumb/full variants, uploads them to R2 (`cdn.devamon.com.ar`) and updates `src/api/artworks.generated.json`. Commit that manifest. See `docs/upload-artworks.md` for details.

## Docs

- [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) — project status, pending items and roadmap
- [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md) — architecture and data flow
- [docs/upload-artworks.md](docs/upload-artworks.md) — R2 artwork pipeline
