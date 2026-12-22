export interface ArtworkItem {
  id: string
  title: string
  image: string
  thumb?: string
  tags?: string[]
  username?: string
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

export interface TagDef {
  id: string
  label: string
}

export interface WaitlistResponse {
  status: CommissionStatus
  slots: number
  total: number
  entries: string[]
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  perPage: number
}
