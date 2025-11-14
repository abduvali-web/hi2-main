import { NextResponse } from 'next/server'

/**
 * Cache Control Header Configurations
 * Reference: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control
 */

export interface CacheConfig {
  maxAge?: number // in seconds
  sMaxAge?: number // in seconds (shared cache - CDN)
  staleWhileRevalidate?: number // in seconds
  staleIfError?: number // in seconds
  public?: boolean
  private?: boolean
  noStore?: boolean
  noCache?: boolean
}

/**
 * Build Cache-Control header value
 */
export function buildCacheControl(config: CacheConfig): string {
  const parts: string[] = []

  if (config.noStore) parts.push('no-store')
  if (config.noCache) parts.push('no-cache')
  if (config.public) parts.push('public')
  if (config.private) parts.push('private')

  if (config.maxAge !== undefined) parts.push(`max-age=${config.maxAge}`)
  if (config.sMaxAge !== undefined) parts.push(`s-maxage=${config.sMaxAge}`)
  if (config.staleWhileRevalidate !== undefined) {
    parts.push(`stale-while-revalidate=${config.staleWhileRevalidate}`)
  }
  if (config.staleIfError !== undefined) {
    parts.push(`stale-if-error=${config.staleIfError}`)
  }

  return parts.join(', ')
}

/**
 * Common Cache Presets
 */
export const CACHE_PRESETS = {
  // No caching - Always fetch fresh
  NO_CACHE: { noStore: true } as CacheConfig,

  // Browser cache only - 5 minutes
  SHORT: {
    maxAge: 5 * 60, // 5 minutes
    public: true,
    staleWhileRevalidate: 10 * 60, // Allow stale for 10 min
  } as CacheConfig,

  // Browser cache - 1 hour
  MEDIUM: {
    maxAge: 60 * 60, // 1 hour
    public: true,
    staleWhileRevalidate: 24 * 60 * 60, // Allow stale for 24 hours
  } as CacheConfig,

  // Browser cache - 1 day
  LONG: {
    maxAge: 24 * 60 * 60, // 1 day
    public: true,
    staleWhileRevalidate: 7 * 24 * 60 * 60, // Allow stale for 7 days
  } as CacheConfig,

  // Static assets - 30 days
  STATIC: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
    public: true,
    immutable: true,
  } as CacheConfig & { immutable?: boolean },

  // Private user data - 5 minutes
  PRIVATE_SHORT: {
    maxAge: 5 * 60, // 5 minutes
    private: true,
  } as CacheConfig,

  // API responses - 1 minute
  API_SHORT: {
    maxAge: 60, // 1 minute
    public: true,
    staleWhileRevalidate: 5 * 60, // Allow stale for 5 minutes
  } as CacheConfig,

  // API responses - 5 minutes
  API_MEDIUM: {
    maxAge: 5 * 60, // 5 minutes
    public: true,
    staleWhileRevalidate: 60 * 60, // Allow stale for 1 hour
  } as CacheConfig,
}

/**
 * Add cache headers to a NextResponse
 */
export function withCacheHeaders(
  response: NextResponse,
  config: CacheConfig = CACHE_PRESETS.NO_CACHE
): NextResponse {
  const cacheControl = buildCacheControl(config)
  response.headers.set('Cache-Control', cacheControl)
  return response
}

/**
 * Helper function for common API response patterns
 */
export const cacheStrategies = {
  // Statistics - cache for 5 minutes, allow stale for 1 hour
  statistics: () => CACHE_PRESETS.API_MEDIUM,

  // Orders list - cache for 1 minute, allow stale for 5 minutes
  orders: () => CACHE_PRESETS.API_SHORT,

  // Clients list - cache for 5 minutes
  clients: () => CACHE_PRESETS.API_MEDIUM,

  // Admin list - cache for 5 minutes
  admins: () => CACHE_PRESETS.API_MEDIUM,

  // User profile - no cache (private)
  profile: () => CACHE_PRESETS.PRIVATE_SHORT,

  // Auth - never cache
  auth: () => CACHE_PRESETS.NO_CACHE,
}

/**
 * Example usage in API routes:
 * 
 * export async function GET(request: NextRequest) {
 *   const data = await fetchData()
 *   const response = NextResponse.json(data)
 *   return withCacheHeaders(response, CACHE_PRESETS.API_MEDIUM)
 * }
 */
