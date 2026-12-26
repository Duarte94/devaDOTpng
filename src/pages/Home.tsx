import { motion } from 'framer-motion'
import Hero from '../components/Hero'
import GlassCard from '../components/ui/GlassCard'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import QueryError from '../components/ui/QueryError'
import { fetchWaitlist } from '../api/queries'
import { useQuery } from '../hooks/useQuery'
import { ENTRY_STATUS_META } from '../constants/waitlist'
import { LINKS } from '../constants/links'
import commissionBanner from '../assets/commission-banner.png'
import patreonBanner from '../assets/patreon-banner.png'

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' as const },
  transition: { duration: 0.5, ease: 'easeOut' as const },
}

const stagger = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' as const },
  transition: { duration: 0.5, ease: 'easeOut' as const, delay: 0.1 },
}

const statusColor: Record<string, string> = {
  open: 'text-cyan',
  waitlist: 'text-white',
  closed: 'text-red-400',
}

export default function Home() {
  const { data: waitlist, loading: wlLoading, error: wlError, retry: retryWaitlist } = useQuery(fetchWaitlist, [])

  return (
    <>
      <h1 className="sr-only">Deva.png — Artist Portfolio</h1>
      <Hero commissionStatus={waitlist?.status} />
      <main className="max-w-6xl mx-auto px-4 py-12 space-y-16">
        <motion.section {...fadeUp}>
          <GlassCard className="p-8">
            <p className="text-cyan text-lg font-semibold mb-4">About me:</p>
            <p className="text-white/70 text-sm leading-relaxed">
              Hi! I'm from Argentina and I love drawing and playing video games.<br />
              I started by copying my favorite characters from anime series, and over time, that passion grew into creating my own characters, poses, and a style that continues to evolve with every piece.<br />
              My goal is to help bring your ideas to life with creativity and attention to detail.
            </p>
            <div className="flex gap-12 mt-6">
              <div>
                <p className="text-cyan text-sm font-semibold mb-2">Likes:</p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="cyan">Digimon</Badge>
                  <Badge variant="cyan">Hatsune Miku</Badge>
                  <Badge variant="cyan">Rhythm Games</Badge>
                </div>
              </div>
              <div>
                <p className="text-cyan text-sm font-semibold mb-2">Dislikes:</p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="red">Summer</Badge>
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div {...fadeUp}>
            <GlassCard
              className="relative overflow-hidden p-8"
              style={{ backgroundImage: `url(${commissionBanner})`, backgroundPosition: 'right', backgroundRepeat: 'no-repeat', backgroundSize: 'auto 100%' }}
            >
              <div className="w-1/2 md:w-auto">
                <p className="text-white text-lg font-semibold">
                  Commission status:<br />
                  <span className={`${statusColor[waitlist?.status ?? 'open'] ?? 'text-cyan'} font-bold text-3xl`}>
                    {waitlist ? waitlist.status.toUpperCase() : '...'}
                  </span>
                </p>
                <div className="mt-6">
                  <Button to="/commissions" variant="primary" className="h-10 px-6 text-sm">
                    + Info
                  </Button>
                </div>
              </div>
            </GlassCard>
          </motion.div>

          <motion.div {...stagger}>
            <GlassCard
              className="relative overflow-hidden p-8"
              style={{ backgroundImage: `url(${patreonBanner})`, backgroundPosition: 'right', backgroundRepeat: 'no-repeat', backgroundSize: 'auto 100%' }}
            >
              <div className="w-1/2 md:w-auto">
                <p className="text-white text-lg font-semibold">
                  Join Patreon to get exclusive<br />
                  <span className="text-cyan font-bold text-3xl">DISCOUNTS.</span>
                </p>
                <div className="mt-6">
                  <Button href={LINKS.patreon} target="_blank" rel="noopener noreferrer" variant="primary" className="h-10 px-6 text-sm">
                    Join
                  </Button>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>

        <motion.section {...fadeUp}>
          <GlassCard className="p-8 max-w-sm mx-auto text-center">
            <p className="text-white text-xl font-semibold mb-1">WAITLIST</p>
            {wlLoading ? (
              <p className="text-white/60 text-xs mb-6">Loading...</p>
            ) : wlError ? (
              <QueryError className="py-2 text-sm" message={wlError} onRetry={retryWaitlist} />
            ) : waitlist ? (
              <>
                <p className="text-white/60 text-xs mb-6">
                  Available slots: {waitlist.slots}/{waitlist.total}
                </p>
                <div className="space-y-2">
                  {waitlist.entries.filter((entry) => entry.name.trim()).map((entry, index) => {
                    const meta = ENTRY_STATUS_META[entry.status] ?? ENTRY_STATUS_META.waiting
                    return (
                      <div
                        key={`${entry.name}-${index}`}
                        className="flex items-center justify-between gap-2 min-h-11 px-4 py-2 rounded-xl border border-white/10 bg-white/5 text-sm"
                      >
                        <span className="text-cyan font-medium truncate">{entry.name}</span>
                        <Badge variant={meta.badge} className="shrink-0">{meta.label}</Badge>
                      </div>
                    )
                  })}
                </div>
              </>
            ) : null}
          </GlassCard>
        </motion.section>
      </main>
    </>
  )
}
