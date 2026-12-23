import { describe, expect, it } from 'vitest'
import { safeHttpUrl } from './url'

describe('safeHttpUrl', () => {
  it('accepts http(s) URLs and rejects javascript/relative values', () => {
    expect(safeHttpUrl('https://x.com/artist/status/123')).toBe('https://x.com/artist/status/123')
    expect(safeHttpUrl('http://example.com/a')).toBe('http://example.com/a')
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(safeHttpUrl('/relative')).toBeNull()
    expect(safeHttpUrl('')).toBeNull()
    expect(safeHttpUrl(undefined)).toBeNull()
  })
})
