import { describe, expect, it } from 'vitest'
import {
  getAvailableTags,
  isFanartArtwork,
  isPublicArtwork,
  sortArtworksNewestFirst,
} from './data'
import type { ArtworkItem } from './types'

const item = (
  id: string,
  tags?: string[],
  date?: string,
  extra: Partial<ArtworkItem> = {},
): ArtworkItem => ({
  id,
  title: id,
  image: id,
  tags,
  date,
  ...extra,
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

  it('routes explicit fanarts and legacy usernames to Fanarts', () => {
    expect(isFanartArtwork(item('gallery'))).toBe(false)
    expect(isFanartArtwork(item('explicit', undefined, undefined, { kind: 'fanart' }))).toBe(true)
    expect(isFanartArtwork(item('legacy', undefined, undefined, { username: '@artist' }))).toBe(true)
    expect(isFanartArtwork(item('gallery-with-kind', undefined, undefined, { kind: 'gallery', username: '@ignored' }))).toBe(false)
  })
})
