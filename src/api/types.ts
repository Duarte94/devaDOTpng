export type ArtworkKind = 'gallery' | 'fanart'

export interface ArtworkItem {
  id: string
  title: string
  image: string
  thumb?: string
  tags?: string[]
  /** Present on fanarts; the artist's display/handle. */
  username?: string
  /** Original post URL shown as the author link for fanarts. */
  sourceUrl?: string
  /** Optional explicit category; legacy entries with a username count as fanarts. */
  kind?: ArtworkKind
  /** Publication sort date (YYYY-MM-DD); newer artworks are shown first. */
  date?: string
  width?: number
  height?: number
}

export interface PriceTier {
  label: string
  value: string
}

export interface PriceCategory {
  title: string
  prices: PriceTier[]
}

export interface CommissionExtra {
  label: string
  percent: number
}

export interface PatreonTier {
  name: string
  description: string
  price: string
  highlighted: boolean
}

export type CommissionStatus = 'open' | 'closed' | 'waitlist'

export type CommissionEntryStatus =
  | 'waiting'
  | 'accepted'
  | 'ongoing'
  | 'finished'
  | 'refunded'
  | 'cancelled'

export interface WaitlistEntry {
  name: string
  status: CommissionEntryStatus
}

export interface TagDef {
  id: string
  label: string
}

export interface WaitlistResponse {
  status: CommissionStatus
  slots: number
  total: number
  entries: WaitlistEntry[]
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  perPage: number
}
