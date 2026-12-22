import { describe, expect, it } from 'vitest'
import { slugify } from './slug'

describe('slugify', () => {
  it('lowercases and replaces spaces with hyphens', () => {
    expect(slugify('Half body')).toBe('half-body')
  })

  it('collapses punctuation and trims edge hyphens', () => {
    expect(slugify('  Full-Render (Deluxe)! ')).toBe('full-render-deluxe')
  })
})
