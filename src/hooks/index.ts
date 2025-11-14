/**
 * Hooks index - Centralized export of all custom hooks
 * Provides a single import point for all reusable hooks
 */

// Enhanced data fetching hook with caching and error handling
export { 
  useDataFetch,
  usePaginatedDataFetch,
  useRealTimeData,
  DataFetchSuspense,
  DefaultErrorFallback,
  DefaultLoadingFallback
} from './useDataFetch'

// Enhanced form validation hook with real-time validation
export { 
  useFormValidation,
  useFieldError,
  formatValidationErrors
} from './useFormValidation'

// Enhanced authentication hook with comprehensive state management
export { 
  useAuth,
  type User,
  type AuthState,
  type UseAuthOptions
} from './useAuth'

// Enhanced orders hook with filtering and pagination
export { 
  useOrders,
  type UseOrdersOptions,
  type OrdersState
} from './useOrders'

// Existing hooks (maintained for backward compatibility)
export { useMobile } from './use-mobile'
export { useToast } from './use-toast'

/**
 * Hook composition utilities for combining multiple hooks
 */
export const useComposedHooks = {
  /**
   * Combine authentication and orders hooks
   */
  useAuthWithOrders: (authOptions?: UseAuthOptions, ordersOptions?: UseOrdersOptions) => {
    const auth = useAuth(authOptions)
    const orders = useOrders(ordersOptions)
    
    return {
      auth,
      orders,
      isLoading: auth.isLoading || orders.isLoading,
      error: auth.error || orders.error
    }
  },

  /**
   * Combine authentication with mobile detection
   */
  useAuthWithMobile: (authOptions?: UseAuthOptions) => {
    const auth = useAuth(authOptions)
    const isMobile = useMobile()
    
    return {
      auth,
      isMobile,
      isAuthenticated: auth.isAuthenticated,
      user: auth.user
    }
  }
}

/**
 * Hook utilities for common patterns
 */
export const hookUtils = {
  /**
   * Create debounced callback
   */
  useDebounce: <T extends (...args: any[]) => any>(
    callback: T,
    delay: number
  ) => {
    const [debouncedValue, setDebouncedValue] = useState<any>(null)
    
    useEffect(() => {
      const handler = setTimeout(() => {
        setDebouncedValue(() => callback())
      }, delay)
      
      return () => clearTimeout(handler)
    }, [callback, delay])
    
    return debouncedValue
  },

  /**
   * Create local storage hook
   */
  useLocalStorage: <T>(
    key: string,
    initialValue: T
  ) => {
    const [storedValue, setStoredValue] = useState<T>(() => {
      try {
        const item = window.localStorage.getItem(key)
        return item ? JSON.parse(item) : initialValue
      } catch {
        return initialValue
      }
    })

    const setValue = (value: T) => {
      try {
        setStoredValue(value)
        window.localStorage.setItem(key, JSON.stringify(value))
      } catch (error) {
        console.error(`Error saving to localStorage for key ${key}:`, error)
      }
    }

    return [storedValue, setValue] as const
  },

  /**
   * Create media query hook
   */
  useMediaQuery: (query: string) => {
    const [matches, setMatches] = useState(false)
    
    useEffect(() => {
      const media = window.matchMedia(query)
      setMatches(media.matches)
      
      const handleChange = (e: MediaQueryListEvent) => setMatches(e.matches)
      media.addEventListener('change', handleChange)
      
      return () => media.removeEventListener('change', handleChange)
    }, [query])
    
    return matches
  }
}