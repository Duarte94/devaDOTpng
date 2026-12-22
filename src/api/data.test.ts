import { describe, expect, it } from 'vitest'
import { getAvailableTags, isPublicArtwork, sortArtworksNewestFirst } from './data'
import type { ArtworkItem } from './types'

const item = (id: string, tags?: string[], date?: string): ArtworkItem => ({
  id,
  title: id,
  image: id,
  tags,
  date,
})

describe('public artwork filtering', () => {
  it('hides artworks tagged nsfw from public APIs', () => {
    expect(isPublicArtwork(item('sfw', ['oc', 'sfw']))).toBe(true)
    expect(isPublicArtwork(item('explicit', ['oc', 'nsfw']))).toBe(false)
    expect(isPublicArtwork(item('untagged'))).toBe(true)
  })

  it('orders available tags by the catalog and appends custom ones', () => {
    const tags = getAvailableTags([
      item('1', ['renamon', 'sfw', 'oc']),
      item('2', ['oc', 'furry']),
    ])
    expect(tags).toEqual(['oc', 'furry', 'sfw', 'renamon'])
  })

  it('sorts artworks newest first and puts undated ones last', () => {
    const sorted = sortArtworksNewestFirst([
      item('old', ['oc'], '2023-07-11'),
      item('undated', ['oc']),
      item('new', ['oc'], '2026-10-07'),
      item('middle', ['oc'], '2025-02-13'),
    ])
    expect(sorted.map((art) => art.id)).toEqual(['new', 'middle', 'old', 'undated'])
  })
})
