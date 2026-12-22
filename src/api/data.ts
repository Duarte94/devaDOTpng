import type {
  ArtworkItem,
  CommissionExtra,
  PatreonTier,
  PriceCategory,
  WaitlistResponse,
} from './types'
import artworksJson from './artworks.generated.json'
import pricesJson from './data/prices.json'
import extrasJson from './data/extras.json'
import patreonTiersJson from './data/patreon-tiers.json'
import waitlistJson from './data/waitlist.json'

export const artworks = artworksJson as ArtworkItem[]
export const galleryArtworks = artworks.filter((a) => !a.username)
export const fanartArtworks = artworks.filter((a) => a.username)
export const pricesData = pricesJson as PriceCategory[]
export const commissionExtrasData = extrasJson as CommissionExtra[]
export const patreonTiersData = patreonTiersJson as PatreonTier[]
export const waitlistData = waitlistJson as WaitlistResponse
