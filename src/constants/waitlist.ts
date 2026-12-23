import type { CommissionEntryStatus } from '../api/types'

export type BadgeVariant = 'cyan' | 'purple' | 'white' | 'red' | 'yellow' | 'green' | 'orange'

export const ENTRY_STATUS_META: Record<
  CommissionEntryStatus,
  { label: string; badge: BadgeVariant }
> = {
  waiting: { label: 'Waiting', badge: 'yellow' },
  accepted: { label: 'Accepted', badge: 'cyan' },
  ongoing: { label: 'Ongoing', badge: 'purple' },
  finished: { label: 'Finished', badge: 'green' },
  refunded: { label: 'Refunded', badge: 'orange' },
  cancelled: { label: 'Cancelled', badge: 'red' },
}

export const ENTRY_STATUSES = Object.keys(ENTRY_STATUS_META) as CommissionEntryStatus[]
