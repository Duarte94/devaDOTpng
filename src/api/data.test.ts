import { describe, expect, it } from 'vitest'
import { getAvailableTags, isPublicArtwork } from './data'
import type { ArtworkItem } from './types'

const item = (id: string, tags?: string[]): ArtworkItem => ({ id, title: id, image: id, tags })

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
})
