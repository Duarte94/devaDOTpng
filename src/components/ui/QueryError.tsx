import Button from './Button'

interface Props {
  message: string
  onRetry: () => void
  className?: string
}

export default function QueryError({ message, onRetry, className = '' }: Props) {
  return (
    <div className={`text-center ${className}`} role="alert">
      <p className="text-red-400">{message}</p>
      <Button variant="ghost" onClick={onRetry} className="mt-4 h-10 px-5 text-sm">
        Try again
      </Button>
    </div>
  )
}
