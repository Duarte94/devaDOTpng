import { motion } from 'framer-motion'
import GlassCard from './GlassCard'
import Badge from './Badge'
import type { ArtworkItem } from '../../api/types'
import { safeHttpUrl } from '../../lib/url'

interface Props {
  items: ArtworkItem[]
  onItemClick: (item: ArtworkItem) => void
  className?: string
}

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06 },
  },
}

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
}

export default function ArtworkGrid({ items, onItemClick, className = '' }: Props) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 ${className}`}
    >
      {items.map((art) => {
        const sourceUrl = safeHttpUrl(art.sourceUrl)
        return (
          <motion.div
            key={art.id}
            variants={item}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            className="group relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition-all duration-300 hover:border-cyan/40 hover:shadow-[0_0_20px_rgba(82,208,208,0.15)] focus-within:outline-2 focus-within:outline-cyan focus-within:outline-offset-2"
          >
            <button
              type="button"
              onClick={() => onItemClick(art)}
              aria-label={`Ver ${art.title}`}
              className="absolute inset-0 block h-full w-full cursor-pointer border-0 bg-transparent p-0 text-left outline-none"
            >
              <img
                src={art.thumb || art.image}
                alt={art.title}
                loading="lazy"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                className="protected-art absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300" />
              <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-all duration-300">
                {!art.username && (
                  <p className="text-white text-sm font-semibold truncate">{art.title}</p>
                )}
                {art.tags && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {art.tags.map((tag) => (
                      <Badge key={tag} variant="cyan">{tag}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </button>
            {art.username && (
              sourceUrl ? (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="absolute bottom-2 left-2 z-10 rounded-2xl border border-white/5 bg-[#141414] px-2 py-0.5 text-xs text-white/80 no-underline transition-colors hover:text-cyan hover:underline focus-visible:outline-2 focus-visible:outline-cyan focus-visible:outline-offset-2"
                  title="Ver publicación original"
                >
                  {art.username}
                </a>
              ) : (
                <GlassCard className="pointer-events-none absolute bottom-2 left-2 z-10 px-2 py-0.5 text-xs text-white/80">
                  {art.username}
                </GlassCard>
              )
            )}
          </motion.div>
        )
      })}
    </motion.div>
  )
}
