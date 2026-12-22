import { useState, useEffect, useCallback } from 'react'

export interface QueryState<T> {
  data: T | null
  loading: boolean
  error: string | null
  retry: () => void
}

function friendlyError(err: unknown): string {
  const status = (err as { response?: { status?: number } } | null)?.response?.status
  if (status === 404) return 'Content not found.'
  if (status && status >= 500) return 'The server had a problem. Please try again in a moment.'
  if (status === 0 || (err as { code?: string } | null)?.code === 'ERR_NETWORK') {
    return 'Connection problem. Check your internet and try again.'
  }
  return 'Something went wrong while loading. Please try again.'
}

export function useQuery<T>(
  queryFn: (signal: AbortSignal) => Promise<T>,
  deps: unknown[] = [],
): QueryState<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoading(true)
    setError(null)
    queryFn(controller.signal)
      .then((d) => {
        if (active) setData(d)
      })
      .catch((err) => {
        if (!active || controller.signal.aborted) return
        setError(friendlyError(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [...deps, attempt])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  return { data, loading, error, retry }
}
