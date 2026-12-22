import { describe, expect, it } from 'vitest'
import type { ArtworkItem } from './types'
import { paginateArtworks } from './paginate'

const items: ArtworkItem[] = [
  { id: '1', title: 'One', image: 'a', tags: ['headshot', 'oc'] },
  { id: '2', title: 'Two', image: 'b', tags: ['fullbody'] },
  { id: '3', title: 'Three', image: 'c', tags: ['oc'] },
]

describe('paginateArtworks', () => {
  it('returns everything when no pagination is provided', () => {
    const result = paginateArtworks(items)
    expect(result.items).toHaveLength(3)
    expect(result.total).toBe(3)
    expect(result.perPage).toBe(3)
  })

  it('slices pages and keeps the total count', () => {
    const result = paginateArtworks(items, { page: 2, perPage: 2 })
    expect(result.items.map((item) => item.id)).toEqual(['3'])
    expect(result.total).toBe(3)
    expect(result.page).toBe(2)
  })

  it('filters by any of the requested tags', () => {
    const result = paginateArtworks(items, { tags: ['headshot', 'fullbody'] })
    expect(result.items.map((item) => item.id)).toEqual(['1', '2'])
  })

  it('normalizes invalid pages', () => {
    const result = paginateArtworks(items, { page: -4, perPage: 2 })
    expect(result.page).toBe(1)
    expect(result.items.map((item) => item.id)).toEqual(['1', '2'])
  })
})
