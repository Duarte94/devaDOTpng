import type { ArtworkItem, Paginated } from './types'

export interface ArtworkQuery {
  page?: number
  perPage?: number
  tags?: string[]
}

export function paginateArtworks(
  source: ArtworkItem[],
  { page = 1, perPage, tags = [] }: ArtworkQuery = {},
): Paginated<ArtworkItem> {
  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1
  const filtered = tags.length
    ? source.filter((art) => art.tags?.some((tag) => tags.includes(tag)))
    : source
  const safePerPage = perPage && perPage > 0 ? Math.floor(perPage) : filtered.length || 1
  const start = (safePage - 1) * safePerPage
  return {
    items: filtered.slice(start, start + safePerPage),
    total: filtered.length,
    page: safePage,
    perPage: safePerPage,
  }
}
