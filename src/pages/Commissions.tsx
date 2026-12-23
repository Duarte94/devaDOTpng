import { useState } from 'react'
import { motion } from 'framer-motion'
import SectionTitle from '../components/ui/SectionTitle'
import ToSModal from '../components/ToSModal'
import CommissionCard from '../components/CommissionCard'
import Button from '../components/ui/Button'
import QueryError from '../components/ui/QueryError'
import { fetchPrices, fetchCommissionExtras, fetchWaitlist } from '../api/queries'
import { useQuery } from '../hooks/useQuery'
import { LINKS } from '../constants/links'
import { slugify } from '../lib/slug'
import commissionHeadshot from '../assets/commission-headshot.webp'
import commissionHalfBody from '../assets/commission-half-body.webp'
import commissionFullBody from '../assets/commission-full-body.webp'

const categoryImages: Record<string, string> = {
  headshot: commissionHeadshot,
  'half-body': commissionHalfBody,
  'full-body': commissionFullBody,
}

const TOS_STORAGE_KEY = 'tos-accepted-v2026-12'

function readAccepted(): boolean {
  try {
    return sessionStorage.getItem(TOS_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export default function Commissions() {
  const [accepted, setAccepted] = useState(readAccepted)

  const handleAcceptChange = (value: boolean) => {
    setAccepted(value)
    try {
      if (value) sessionStorage.setItem(TOS_STORAGE_KEY, 'true')
      else sessionStorage.removeItem(TOS_STORAGE_KEY)
    } catch {
      // Storage can be unavailable (private mode); acceptance still works for this page view.
    }
  }

  const { data: prices, loading, error, retry } = useQuery(fetchPrices, [])
  const { data: extras, error: extrasError, retry: retryExtras } = useQuery(fetchCommissionExtras, [])
  const { data: waitlist } = useQuery(fetchWaitlist, [])
  const commissionStatus = waitlist?.status ?? 'open'
  const isClosed = commissionStatus === 'closed'
  const isWaitlist = commissionStatus === 'waitlist'
  const requestLabel = isClosed ? 'COMMISSIONS CLOSED' : isWaitlist ? 'JOIN WAITLIST' : 'MAKE YOUR REQUEST'

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <SectionTitle as="h1">COMMISSIONS</SectionTitle>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="mt-8"
      >
        <ToSModal accepted={accepted} onAcceptChange={handleAcceptChange} />
      </motion.div>

      <p className="text-white text-sm text-center mt-2">
        PLEASE READ THE TERMS OF SERVICE FIRST
      </p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15 }}
        className="mt-8 space-y-3"
      >
        <Button
          variant="primary"
          href={LINKS.requestForm}
          target="_blank"
          rel="noopener noreferrer"
          disabled={!accepted || isClosed}
          className="w-full h-12 px-6 text-sm md:text-base disabled:opacity-60"
        >
          {requestLabel}
        </Button>
        <Button
          variant="secondary"
          href={LINKS.trello}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-auto min-h-12 px-5 py-3 text-sm md:text-base leading-snug"
        >
          <span className="inline-flex items-center gap-2">
            <i className="fa-brands fa-trello" /> Check your commission status on Trello
          </span>
        </Button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="mt-12"
      >
        <p className="text-white text-lg font-semibold mb-4">Prices</p>

        {loading ? (
          <p className="text-white/50 text-center mt-4">Loading...</p>
        ) : error ? (
          <QueryError className="mt-6" message={error} onRetry={retry} />
        ) : (
          <div className="space-y-3">
            {(prices ?? []).map((p) => (
              <CommissionCard
                key={p.title}
                title={p.title}
                image={categoryImages[slugify(p.title)] ?? commissionHeadshot}
                prices={p.prices}
              />
            ))}
          </div>
        )}

        <p className="text-white/60 text-sm mt-6 leading-relaxed">
          <span className="text-white font-semibold">Extras</span><br /><br />
          {extrasError ? (
            <span className="text-red-400">
              Couldn't load extras.{' '}
              <button type="button" onClick={retryExtras} className="underline text-cyan cursor-pointer bg-transparent border-none">
                Try again
              </button>
            </span>
          ) : (
            (extras ?? []).map((e) => (
              <span key={e.label}>
                {e.label}: +{e.percent}%<br />
              </span>
            ))
          )}
        </p>
      </motion.div>
    </main>
  )
}
