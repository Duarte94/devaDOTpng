import { describe, expect, it, vi } from 'vitest'
import worker from './worker'

const call = (path: string, init?: RequestInit, env = {}) =>
  worker.fetch(new Request(`https://test.devamon.com.ar${path}`, init), env)

describe('worker API', () => {
  it('serves commission prices as JSON with the updated labels', async () => {
    const res = await call('/api/commissions/prices')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    const body = await res.json()
    expect(body.map((category: { title: string }) => category.title)).toEqual([
      'Headshot',
      'Half body',
      'Full body',
    ])
    for (const category of body) {
      expect(category.prices.map((tier: { label: string }) => tier.label)).toEqual([
        'Sketch',
        'Flat',
        'Full render',
      ])
    }
  })

  it('serves waitlist data with a status', async () => {
    const res = await call('/api/waitlist')
    const body = await res.json()
    expect(['open', 'waitlist', 'closed']).toContain(body.status)
    expect(Array.isArray(body.entries)).toBe(true)
    expect(body.entries[0]).toMatchObject({ name: expect.any(String), status: expect.any(String) })
  })

  it('paginates gallery items according to query params', async () => {
    const res = await call('/api/gallery?page=1&perPage=1&tags=oc,fanart')
    const body = await res.json()
    expect(body.page).toBe(1)
    expect(body.perPage).toBe(1)
    expect(body.items.length).toBeLessThanOrEqual(1)
    expect(typeof body.total).toBe('number')
  })

  it('serves the tags used by public gallery artworks', async () => {
    const res = await call('/api/tags')
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body)).toBe(true)
  })

  it('returns 404 for unknown API routes', async () => {
    const res = await call('/api/does-not-exist')
    expect(res.status).toBe(404)
  })

  it('rejects non-GET API requests', async () => {
    const res = await call('/api/waitlist', { method: 'POST' })
    expect(res.status).toBe(405)
  })

  it('delegates non-API requests to static assets', async () => {
    const assetsFetch = vi.fn(async () => new Response('asset'))
    const res = await call('/gallery', undefined, { ASSETS: { fetch: assetsFetch } })
    expect(assetsFetch).toHaveBeenCalledTimes(1)
    expect(await res.text()).toBe('asset')
  })
})
