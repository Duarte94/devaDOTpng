import { useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import type { ArtworkItem } from '../../api/types'
import { safeHttpUrl } from '../../lib/url'

interface Props {
  items: ArtworkItem[]
  index: number | null
  onClose: () => void
  onIndexChange: (index: number) => void
}

export default function Lightbox({ items, index, onClose, onIndexChange }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const current = index !== null ? items[index] ?? null : null
  const open = !!current
  const sourceUrl = safeHttpUrl(current?.sourceUrl)
  const { containerRef, handleKeyDown } = useFocusTrap<HTMLDivElement>(open)

  const hasMultiple = items.length > 1
  const goPrev = useCallback(() => {
    if (index === null || !hasMultiple) return
    onIndexChange((index - 1 + items.length) % items.length)
  }, [index, items.length, hasMultiple, onIndexChange])
  const goNext = useCallback(() => {
    if (index === null || !hasMultiple) return
    onIndexChange((index + 1) % items.length)
  }, [index, items.length, hasMultiple, onIndexChange])

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') goPrev()
      else if (e.key === 'ArrowRight') goNext()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose, goPrev, goNext])

  useEffect(() => {
    if (!open) return
    const scroller = document.getElementById('main-scroll')
    const previous = scroller?.style.overflow ?? ''
    if (scroller) scroller.style.overflow = 'hidden'
    return () => {
      if (scroller) scroller.style.overflow = previous
    }
  }, [open])

  return (
    <AnimatePresence>
      {open && current && (
        <motion.div
          ref={containerRef}
          onKeyDown={handleKeyDown}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={current.title || 'Image preview'}
        >
          <button
            ref={closeRef}
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center text-white/70 hover:text-white transition-colors cursor-pointer bg-transparent border-none text-2xl z-10"
            aria-label="Close"
          >
            <i className="fa-solid fa-xmark" />
          </button>

          {hasMultiple && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); goPrev() }}
                className="absolute left-2 md:left-5 z-10 w-11 h-11 flex items-center justify-center rounded-full glass text-white/80 hover:text-white transition-colors cursor-pointer"
                aria-label="Previous artwork"
              >
                <i className="fa-solid fa-chevron-left" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); goNext() }}
                className="absolute right-2 md:right-5 z-10 w-11 h-11 flex items-center justify-center rounded-full glass text-white/80 hover:text-white transition-colors cursor-pointer"
                aria-label="Next artwork"
              >
                <i className="fa-solid fa-chevron-right" />
              </button>
            </>
          )}

          <div className="flex flex-col items-center gap-4 max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
            <motion.img
              key={current.image}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              src={current.image}
              alt={current.title}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="protected-art max-h-[80vh] max-w-[90vw] object-contain rounded-2xl"
            />
            <div className="text-center">
              <p className="text-white font-semibold text-sm md:text-base">{current.title}</p>
              {current.username && (
                sourceUrl ? (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 text-cyan text-xs md:text-sm hover:underline focus-visible:outline-2 focus-visible:outline-cyan focus-visible:outline-offset-2 rounded"
                    title="Ver publicación original"
                  >
                    <span>{current.username}</span>
                    <i className="fa-solid fa-arrow-up-right-from-square text-[10px]" aria-hidden="true" />
                  </a>
                ) : (
                  <p className="text-cyan text-xs md:text-sm mt-1">{current.username}</p>
                )
              )}
            </div>
          </div>

          {hasMultiple && index !== null && (
            <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/60 text-xs">
              {index + 1} / {items.length}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
