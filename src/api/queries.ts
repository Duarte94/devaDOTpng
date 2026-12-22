import { client } from './client'
import type {
  PriceCategory,
  PatreonTier,
  WaitlistResponse,
  Paginated,
  ArtworkItem,
  CommissionExtra,
} from './types'

// Dev-only: the mock adapter is code-split out of the production bundle.
// In production every /api/* request is served by src/worker.ts on Cloudflare Workers.
let mockReady: Promise<unknown> | null = null
if (import.meta.env.DEV) {
  mockReady = import('./setupMock')
}

async function ready(): Promise<void> {
  if (mockReady) await mockReady
}

export async function fetchGallery(
  params?: { page?: number; perPage?: number; tags?: string[] },
  signal?: AbortSignal,
): Promise<Paginated<ArtworkItem>> {
  await ready()
  const res = await client.get('/gallery', {
    params: {
      page: params?.page ?? 1,
      perPage: params?.perPage ?? 999,
      tags: params?.tags?.length ? params.tags.join(',') : undefined,
    },
    signal,
  })
  return res.data
}

export async function fetchFanarts(
  params?: { page?: number; perPage?: number },
  signal?: AbortSignal,
): Promise<Paginated<ArtworkItem>> {
  await ready()
  const res = await client.get('/fanarts', {
    params: {
      page: params?.page ?? 1,
      perPage: params?.perPage ?? 999,
    },
    signal,
  })
  return res.data
}

export async function fetchTags(signal?: AbortSignal): Promise<string[]> {
  await ready()
  const res = await client.get('/tags', { signal })
  return res.data
}

export async function fetchPrices(signal?: AbortSignal): Promise<PriceCategory[]> {
  await ready()
  const res = await client.get('/commissions/prices', { signal })
  return res.data
}

export async function fetchPatreonTiers(signal?: AbortSignal): Promise<PatreonTier[]> {
  await ready()
  const res = await client.get('/patreon/tiers', { signal })
  return res.data
}

export async function fetchWaitlist(signal?: AbortSignal): Promise<WaitlistResponse> {
  await ready()
  const res = await client.get('/waitlist', { signal })
  return res.data
}

export async function fetchCommissionExtras(signal?: AbortSignal): Promise<CommissionExtra[]> {
  await ready()
  const res = await client.get('/commissions/extras', { signal })
  return res.data
}
