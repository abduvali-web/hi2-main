/**
 * Client-side caching utility for frequently accessed data
 * Provides TTL-based caching with localStorage persistence
 */

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number // Time to live in milliseconds
}

interface CacheOptions {
  ttl?: number // Time to live in milliseconds (default: 5 minutes)
  persist?: boolean // Whether to persist in localStorage (default: true)
}

class ClientCache {
  private cache = new Map<string, CacheEntry<any>>()
  private readonly DEFAULT_TTL = 5 * 60 * 1000 // 5 minutes

  constructor() {
    // Load persisted cache from localStorage on initialization
    if (typeof window !== 'undefined') {
      this.loadFromStorage()
    }
  }

  /**
   * Set data in cache
   */
  set<T>(key: string, data: T, options: CacheOptions = {}): void {
    const { ttl = this.DEFAULT_TTL, persist = true } = options
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl
    }

    this.cache.set(key, entry)

    // Persist to localStorage if enabled
    if (persist && typeof window !== 'undefined') {
      try {
        localStorage.setItem(`cache_${key}`, JSON.stringify(entry))
      } catch (error) {
        console.warn('Failed to cache data to localStorage:', error)
      }
    }
  }

  /**
   * Get data from cache
   */
  get<T>(key: string): T | null {
    // Check memory cache first
    const entry = this.cache.get(key)
    
    if (entry) {
      if (this.isExpired(entry)) {
        this.delete(key)
        return null
      }
      return entry.data
    }

    // Check localStorage if not in memory
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(`cache_${key}`)
        if (stored) {
          const parsedEntry: CacheEntry<T> = JSON.parse(stored)
          if (!this.isExpired(parsedEntry)) {
            // Restore to memory cache
            this.cache.set(key, parsedEntry)
            return parsedEntry.data
          } else {
            // Remove expired entry from localStorage
            localStorage.removeItem(`cache_${key}`)
          }
        }
      } catch (error) {
        console.warn('Failed to retrieve cached data from localStorage:', error)
      }
    }

    return null
  }

  /**
   * Check if cache entry exists and is not expired
   */
  has(key: string): boolean {
    return this.get(key) !== null
  }

  /**
   * Delete specific cache entry
   */
  delete(key: string): void {
    this.cache.delete(key)
    
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(`cache_${key}`)
      } catch (error) {
        console.warn('Failed to remove cached data from localStorage:', error)
      }
    }
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear()
    
    if (typeof window !== 'undefined') {
      try {
        // Remove all cache entries from localStorage
        const keys = Object.keys(localStorage)
        keys.forEach(key => {
          if (key.startsWith('cache_')) {
            localStorage.removeItem(key)
          }
        })
      } catch (error) {
        console.warn('Failed to clear cached data from localStorage:', error)
      }
    }
  }

  /**
   * Get or set cache entry with fetch function
   */
  async getOrSet<T>(
    key: string, 
    fetchFn: () => Promise<T>, 
    options: CacheOptions = {}
  ): Promise<T> {
    // Try to get from cache first
    const cached = this.get<T>(key)
    if (cached !== null) {
      return cached
    }

    // Fetch fresh data
    try {
      const data = await fetchFn()
      this.set(key, data, options)
      return data
    } catch (error) {
      // If fetch fails, try to return stale cached data if available
      const staleData = this.getStale<T>(key)
      if (staleData !== null) {
        console.warn('Using stale cached data due to fetch error:', error)
        return staleData
      }
      throw error
    }
  }

  /**
   * Preload data into cache
   */
  async preload<T>(key: string, fetchFn: () => Promise<T>, options: CacheOptions = {}): Promise<void> {
    try {
      const data = await fetchFn()
      this.set(key, data, options)
    } catch (error) {
      console.warn(`Failed to preload cache for key ${key}:`, error)
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }

  private isExpired(entry: CacheEntry<any>): boolean {
    return Date.now() - entry.timestamp > entry.ttl
  }

  private getStale<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (entry) {
      return entry.data
    }

    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(`cache_${key}`)
        if (stored) {
          const parsedEntry: CacheEntry<T> = JSON.parse(stored)
          return parsedEntry.data
        }
      } catch (error) {
        console.warn('Failed to retrieve stale cached data:', error)
      }
    }

    return null
  }

  private loadFromStorage(): void {
    if (typeof window === 'undefined') return

    try {
      const keys = Object.keys(localStorage)
      keys.forEach(key => {
        if (key.startsWith('cache_')) {
          const cacheKey = key.replace('cache_', '')
          try {
            const stored = localStorage.getItem(key)
            if (stored) {
              const entry: CacheEntry<any> = JSON.parse(stored)
              if (!this.isExpired(entry)) {
                this.cache.set(cacheKey, entry)
              } else {
                // Remove expired entry
                localStorage.removeItem(key)
              }
            }
          } catch (error) {
            console.warn(`Failed to load cache entry for ${cacheKey}:`, error)
          }
        }
      })
    } catch (error) {
      console.warn('Failed to load cache from localStorage:', error)
    }
  }
}

// Export singleton instance
export const clientCache = new ClientCache()

// Export convenience functions
export const setCache = <T>(key: string, data: T, options?: CacheOptions) => 
  clientCache.set(key, data, options)

export const getCache = <T>(key: string): T | null => 
  clientCache.get<T>(key)

export const getOrSetCache = <T>(
  key: string, 
  fetchFn: () => Promise<T>, 
  options?: CacheOptions
): Promise<T> => 
  clientCache.getOrSet(key, fetchFn, options)

export const deleteCache = (key: string) => 
  clientCache.delete(key)

export const clearCache = () => 
  clientCache.clear()

// Cache keys for different data types
export const CACHE_KEYS = {
  STATISTICS: 'statistics',
  ORDERS: (date?: string) => `orders_${date || 'all'}`,
  CLIENTS: 'clients',
  ADMINS: (role?: string) => `admins_${role || 'all'}`,
  USER_PROFILE: 'user_profile',
  COURIER_ORDERS: 'courier_orders'
} as const