import type { BadgeVariant } from '../../constants/waitlist'

interface Props {
  children: string
  variant?: BadgeVariant
  className?: string
}

const variantStyles: Record<BadgeVariant, string> = {
  cyan: 'bg-cyan/15 text-cyan border-cyan/30',
  purple: 'bg-purple/15 text-white border-purple/30',
  white: 'bg-white/10 text-white/80 border-white/20',
  red: 'bg-red-500/15 text-red-400 border-red-500/30',
  yellow: 'bg-yellow-400/15 text-yellow-300 border-yellow-400/30',
  green: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
  orange: 'bg-orange-400/15 text-orange-300 border-orange-400/30',
}

export default function Badge({ children, variant = 'cyan', className = '' }: Props) {
  return (
    <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full border ${variantStyles[variant]} ${className}`}>
      {children}
    </span>
  )
}
