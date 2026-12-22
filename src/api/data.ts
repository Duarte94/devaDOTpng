import type {
  ArtworkItem,
  CommissionExtra,
  PatreonTier,
  PriceCategory,
  TagDef,
  WaitlistResponse,
} from './types'
import artworksJson from './artworks.generated.json'
import pricesJson from './data/prices.json'
import extrasJson from './data/extras.json'
import patreonTiersJson from './data/patreon-tiers.json'
import waitlistJson from './data/waitlist.json'
import tagsJson from './data/tags.json'

export const artworks = artworksJson as ArtworkItem[]
export const tagCatalog = tagsJson as TagDef[]

/** Tag ids that must never be exposed in the public gallery/fanarts APIs. */
export const HIDDEN_PUBLIC_TAGS = ['nsfw'] as const

export function isPublicArtwork(item: ArtworkItem): boolean {
  return !item.tags?.some((tag) => (HIDDEN_PUBLIC_TAGS as readonly string[]).includes(tag))
}

export const galleryArtworks = artworks.filter((a) => !a.username && isPublicArtwork(a))
export const fanartArtworks = artworks.filter((a) => a.username && isPublicArtwork(a))
export const pricesData = pricesJson as PriceCategory[]
export const commissionExtrasData = extrasJson as CommissionExtra[]
export const patreonTiersData = patreonTiersJson as PatreonTier[]
export const waitlistData = waitlistJson as WaitlistResponse

/** Tags actually used by the given public artworks, ordered by the catalog (unknown ones appended). */
export function getAvailableTags(items: ArtworkItem[]): string[] {
  const used = new Set(items.flatMap((item) => item.tags ?? []))
  const catalogIds = tagCatalog.map((tag) => tag.id).filter((id) => used.has(id))
  const extras = Array.from(used)
    .filter((id) => !tagCatalog.some((tag) => tag.id === id))
    .sort()
  return [...catalogIds, ...extras]
}
