import {
  commissionExtrasData,
  fanartArtworks,
  galleryArtworks,
  getAvailableTags,
  patreonTiersData,
  pricesData,
  waitlistData,
} from './api/data'
import { paginateArtworks } from './api/paginate'

interface Env {
  ASSETS?: { fetch(request: Request): Promise<Response> }
}

function json(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      ...init.headers,
    },
  })
}

function parseTags(value: string | null): string[] {
  return value ? value.split(',').map((tag) => tag.trim()).filter(Boolean) : []
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (!url.pathname.startsWith('/api/')) {
      if (env.ASSETS) return env.ASSETS.fetch(request)
      return json({ error: 'Not found' }, { status: 404 })
    }

    if (request.method !== 'GET') {
      return json({ error: 'Method not allowed' }, { status: 405 })
    }

    const params = url.searchParams
    const page = Number(params.get('page')) || 1
    const perPageParam = Number(params.get('perPage'))
    const perPage = Number.isFinite(perPageParam) && perPageParam > 0 ? perPageParam : undefined

    switch (url.pathname) {
      case '/api/gallery':
        return json(
          paginateArtworks(galleryArtworks, {
            page,
            perPage,
            tags: parseTags(params.get('tags')),
          }),
        )
      case '/api/fanarts':
        return json(paginateArtworks(fanartArtworks, { page, perPage }))
      case '/api/tags':
        return json(getAvailableTags(galleryArtworks))
      case '/api/commissions/prices':
        return json(pricesData)
      case '/api/commissions/extras':
        return json(commissionExtrasData)
      case '/api/patreon/tiers':
        return json(patreonTiersData)
      case '/api/waitlist':
        return json(waitlistData)
      default:
        return json({ error: 'Not found' }, { status: 404 })
    }
  },
}
