/**
 * Enhanced data fetching hook with Suspense, caching, and error handling
 * Provides loading states, error recovery, and retry functionality
 */

import { useState, useEffect, useCallback, Suspense } from 'react'
import { clientCache, getOrSetCache } from '@/lib/client-cache'

interface UseDataFetchOptions<T> {
  suspense?: boolean // Enable Suspense mode
  cacheKey?: string // Cache key for client-side caching
  cacheTTL?: number // Cache time-to-live in milliseconds
  retryCount?: number // Number of retry attempts
  retryDelay?: number // Delay between retries in milliseconds
  onSuccess?: (data: T) => void
  onError?: (error: Error) => void
  staleWhileRevalidate?: boolean // Return stale data while revalidating
}

interface UseDataFetchResult<T> {
  data: T | null
  isLoading: boolean
  error: Error | null
  refetch: () => Promise<void>
  retry: () => Promise<void>
  mutate: (newData: T) => void
  isValidating: boolean
}

interface FetchState<T> {
  data: T | null
  isLoading: boolean
  error: Error | null
  isValidating: boolean
}

/**
 * Generic data fetching hook with caching and error handling
 */
export function useDataFetch<T>(
  fetchFn: () => Promise<T>,
  dependencies: any[] = [],
  options: UseDataFetchOptions<T> = {}
): UseDataFetchResult<T> {
  const {
    suspense = false,
    cacheKey,
    cacheTTL = 5 * 60 * 1000, // 5 minutes default
    retryCount = 3,
    retryDelay = 1000,
    onSuccess,
    onError,
    staleWhileRevalidate = true
  } = options

  const [state, setState] = useState<FetchState<T>>({
    data: null,
    isLoading: true,
    error: null,
    isValidating: false
  })

  const [retryAttempt, setRetryAttempt] = useState(0)

  const executeFetch = useCallback(async (isRetry = false) => {
    setState(prev => ({
      ...prev,
      isLoading: !isRetry,
      isValidating: isRetry,
      error: null
    }))

    try {
      let data: T

      // Use cache if available and not a retry
      if (!isRetry && cacheKey) {
        data = await getOrSetCache(
          cacheKey,
          fetchFn,
          { ttl: cacheTTL }
        )
      } else {
        data = await fetchFn()
      }

      setState({
        data,
        isLoading: false,
        error: null,
        isValidating: false
      })

      setRetryAttempt(0)
      onSuccess?.(data)

    } catch (error) {
      const err = error instanceof Error ? error : new Error('Unknown error occurred')
      
      setState(prev => ({
        ...prev,
        isLoading: false,
        isValidating: false,
        error: err
      }))

      onError?.(err)

      // Auto-retry logic
      if (retryAttempt < retryCount - 1) {
        setRetryAttempt(prev => prev + 1)
        setTimeout(() => executeFetch(true), retryDelay * (retryAttempt + 1))
      }
    }
  }, [fetchFn, cacheKey, cacheTTL, retryCount, retryDelay, retryAttempt, onSuccess, onError])

  // Initial fetch and dependency changes
  useEffect(() => {
    executeFetch()
  }, dependencies)

  const refetch = useCallback(async () => {
    setRetryAttempt(0)
    await executeFetch()
  }, [executeFetch])

  const retry = useCallback(async () => {
    await executeFetch(true)
  }, [executeFetch])

  const mutate = useCallback((newData: T) => {
    setState(prev => ({
      ...prev,
      data: newData
    }))

    // Update cache if key is provided
    if (cacheKey) {
      clientCache.set(cacheKey, newData, { ttl: cacheTTL })
    }
  }, [cacheKey, cacheTTL])

  // Suspense mode
  if (suspense && state.isLoading && !state.data) {
    throw executeFetch()
  }

  return {
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    refetch,
    retry,
    mutate,
    isValidating: state.isValidating
  }
}

/**
 * Hook for paginated data fetching
 */
export function usePaginatedDataFetch<T>(
  fetchFn: (page: number, limit: number) => Promise<{ data: T[]; total: number; hasMore: boolean }>,
  initialPage = 1,
  pageSize = 20,
  options: UseDataFetchOptions<{ data: T[]; total: number; hasMore: boolean }> = {}
) {
  const [page, setPage] = useState(initialPage)
  const [allData, setAllData] = useState<T[]>([])

  const cacheKey = options.cacheKey ? `${options.cacheKey}_page_${page}` : undefined

  const { data, isLoading, error, refetch, isValidating } = useDataFetch(
    () => fetchFn(page, pageSize),
    [page],
    {
      ...options,
      cacheKey
    }
  )

  // Append new data to existing data
  useEffect(() => {
    if (data?.data) {
      if (page === 1) {
        setAllData(data.data)
      } else {
        setAllData(prev => [...prev, ...data.data])
      }
    }
  }, [data, page])

  const loadMore = useCallback(() => {
    if (data?.hasMore && !isLoading) {
      setPage(prev => prev + 1)
    }
  }, [data?.hasMore, isLoading])

  const reset = useCallback(() => {
    setPage(1)
    setAllData([])
  }, [])

  return {
    data: allData,
    currentPage: page,
    isLoading,
    error,
    refetch,
    loadMore,
    reset,
    hasMore: data?.hasMore || false,
    total: data?.total || 0,
    isValidating
  }
}

/**
 * Hook for real-time data with polling
 */
export function useRealTimeData<T>(
  fetchFn: () => Promise<T>,
  pollInterval = 30000, // 30 seconds default
  options: UseDataFetchOptions<T> = {}
) {
  const [lastUpdate, setLastUpdate] = useState(Date.now())

  const { data, isLoading, error, refetch, isValidating } = useDataFetch(
    fetchFn,
    [lastUpdate],
    options
  )

  // Set up polling
  useEffect(() => {
    const interval = setInterval(() => {
      setLastUpdate(Date.now())
    }, pollInterval)

    return () => clearInterval(interval)
  }, [pollInterval])

  return {
    data,
    isLoading,
    error,
    refetch,
    isValidating,
    lastUpdate
  }
}

/**
 * Component for wrapping Suspense boundaries with loading fallbacks
 */
interface DataFetchSuspenseProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  error?: React.ComponentType<{ error: Error; retry: () => void }>
}

export function DataFetchSuspense({ 
  children, 
  fallback = <DefaultLoadingFallback />,
  error: ErrorComponent 
}: DataFetchSuspenseProps) {
  return (
    <Suspense fallback={fallback}>
      <ErrorBoundary fallback={ErrorComponent}>
        {children}
      </ErrorBoundary>
    </Suspense>
  )
}

/**
 * Default loading fallback component
 */
function DefaultLoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <div className="flex flex-col items-center space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    </div>
  )
}

/**
 * Default error fallback component
 */
export function DefaultErrorFallback({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <div className="text-center space-y-4">
        <div className="text-destructive text-lg">⚠️</div>
        <p className="text-muted-foreground">Failed to load data</p>
        <button
          onClick={retry}
          className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
        >
          Try Again
        </button>
        {process.env.NODE_ENV === 'development' && (
          <details className="mt-4 text-left">
            <summary className="cursor-pointer text-sm text-muted-foreground">
              Error Details
            </summary>
            <pre className="mt-2 text-xs bg-destructive/10 p-2 rounded overflow-auto max-h-32">
              {error.message}
            </pre>
          </details>
        )}
      </div>
    </div>
  )
}