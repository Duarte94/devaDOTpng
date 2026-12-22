import { tagCatalog } from '../api/data'

export const ALL_TAGS = tagCatalog.map((tag) => tag.id)

export const tagLabels: Record<string, string> = Object.fromEntries(
  tagCatalog.map((tag) => [tag.id, tag.label]),
)
