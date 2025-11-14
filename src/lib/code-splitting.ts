/**
 * Code Splitting and Dynamic Imports
 * Provides comprehensive code splitting and dynamic import utilities for better performance
 */

export interface ChunkConfig {
  /** Chunk name */
  name: string
  /** Chunk dependencies */
  dependencies: string[]
  /** Chunk priority */
  priority: 'high' | 'medium' | 'low'
  /** Chunk loading strategy */
  loading: 'lazy' | 'eager' | 'prefetch'
  /** Chunk type */
  type: 'initial' | 'async' | 'sync' | 'prefetch' | 'preload'
}

export interface DynamicImportConfig {
  /** Import condition */
  condition: () => boolean
  /** Import function */
  import: () => Promise<any>
  /** Fallback component */
  fallback: React.ComponentType<any>
}

export interface RouteChunkConfig {
  /** Route pattern */
  pattern: string
  /** Chunk configuration */
  config: ChunkConfig
}

/**
 * Code Splitting Manager
 * Manages code splitting and dynamic imports
 */
export class CodeSplittingManager {
  private static instance: CodeSplittingManager
  private routeChunks: Map<string, ChunkConfig> = new Map()
  private dynamicImports: Map<string, DynamicImportConfig> = new Map()
  private loadedChunks: Set<string> = new Set()

  static getInstance(): CodeSplittingManager {
    if (!CodeSplittingManager.instance) {
      CodeSplittingManager.instance = new CodeSplittingManager()
    }
    return CodeSplittingManager.instance
  }

  private constructor() {
    this.setupEventListeners()
  }

  /**
   * Setup event listeners for dynamic imports
   */
  private setupEventListeners() {
    // Listen for route changes
    window.addEventListener('popstate', this.handleRouteChange.bind(this))
    window.addEventListener('hashchange', this.handleRouteChange.bind(this))
  }

  /**
   * Handle route changes
   */
  private handleRouteChange(): void {
    // Clear dynamic imports cache when route changes
    this.dynamicImports.clear()
    this.loadedChunks.clear()
  }

  /**
   * Configure route-based code splitting
   */
  configureRouteChunks(routes: RouteChunkConfig[]): void {
    routes.forEach(route => {
      this.routeChunks.set(route.pattern, route.config)
    })
  }

  /**
   * Configure dynamic imports
   */
  configureDynamicImport(name: string, config: DynamicImportConfig): void {
    this.dynamicImports.set(name, config)
  }

  /**
   * Load chunk dynamically
   */
  async loadChunk(chunkName: string): Promise<any> {
    if (this.loadedChunks.has(chunkName)) {
      return this.dynamicImports.get(chunkName)?.import?.()
    }
    
    const config = this.dynamicImports.get(chunkName)
    if (config?.condition && !config.condition()) {
      return null
    }
    
    try {
      const module = await config.import()
      this.loadedChunks.add(chunkName)
      return module
    } catch (error) {
      console.error(`[CodeSplitting] Failed to load chunk ${chunkName}:`, error)
      throw error
    }
  }

  /**
   * Preload chunks
   */
  async preloadChunks(chunkNames: string[]): Promise<void> {
    const preloadPromises = chunkNames.map(name => this.loadChunk(name))
    
    await Promise.all(preloadPromises)
  }

  /**
   * Get loaded chunks
   */
  getLoadedChunks(): string[] {
    return Array.from(this.loadedChunks)
  }

  /**
   * Clear loaded chunks cache
   */
  clearLoadedChunks(): void {
    this.loadedChunks.clear()
  }

  /**
   * Destroy code splitting manager
   */
  destroy() {
    this.routeChunks.clear()
    this.dynamicImports.clear()
    this.loadedChunks.clear()
  }
}

/**
 * React Hook for code splitting
 */
export function useCodeSplitting(routes: RouteChunkConfig[] = []) {
  const manager = React.useMemo(() => {
    const instance = CodeSplittingManager.getInstance()
    return instance
  }, [])
  
  React.useEffect(() => {
    manager.configureRouteChunks(routes)
  }, [routes])
  
  return {
    loadChunk: manager.loadChunk.bind(manager),
    preloadChunks: manager.preloadChunks.bind(manager),
    getLoadedChunks: manager.getLoadedChunks.bind(manager),
    clearLoadedChunks: manager.clearLoadedChunks.bind(manager),
    configureDynamicImport: manager.configureDynamicImport.bind(manager)
  }
}

/**
 * Dynamic Import Component
 * Provides dynamic import functionality
 */
export function DynamicImport({
  name,
  config,
  children,
  fallback
}: {
  name: string
  config: DynamicImportConfig
  children: React.ReactNode
  fallback?: React.ComponentType<any>
}) {
  const [module, setModule] = React.useState<any>(null)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<Error | null>(null)
  
  const manager = CodeSplittingManager.getInstance()
  
  React.useEffect(() => {
    manager.configureDynamicImport(name, config)
  }, [name, config])
  
  const loadModule = React.useCallback(async () => {
    if (isLoading || module) return
    
    setIsLoading(true)
    setError(null)
    
    try {
      const loadedModule = await manager.loadChunk(name)
      setModule(loadedModule)
      setIsLoading(false)
    } catch (err) {
      setError(err)
      setIsLoading(false)
    }
  }, [isLoading, module, error])
  
  React.useEffect(() => {
    if (module && config?.condition && config.condition()) {
      setModule(module)
    }
  }, [module, config, config?.condition])
  
  if (error && fallback) {
    return React.createElement(fallback)
  }
  
  if (module) {
    return React.createElement('div', {
      dangerouslySetInnerHTML: { __html: module.default || module }
    })
  }
  
  return (
    <div>
      {isLoading && (
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-t-primary-foreground"></div>
          <span className="ml-2">Loading...</span>
        </div>
      )}
      
      {error && (
        <div className="p-4 bg-red-100 text-red-800 rounded-lg">
          <p className="font-semibold">Error loading module</p>
          <p className="text-sm">{error.message}</p>
        </div>
      )}
      
      {module && (
        <div>
          {children}
        </div>
      )}
    </div>
  )
}

/**
 * Utility functions for code splitting
 */
export const CodeSplittingUtils = {
  /**
   * Create route-based chunk configuration
   */
  createRouteChunkConfig: (
    pattern: string,
    config: ChunkConfig
  ): RouteChunkConfig => ({
    pattern,
    config
  }),

  /**
   * Create dynamic import configuration
   */
  createDynamicImportConfig: (
    condition: () => boolean,
    import: () => Promise<any>
  ): DynamicImportConfig => ({
    condition,
    import
  }),

  /**
   * Generate chunk name based on route
   */
  generateChunkName: (route: string, componentName: string): string => {
    return `${route}-${componentName}`
  },

  /**
   * Check if module should be dynamically imported
   */
  shouldDynamicImport: (moduleName: string): boolean => {
    // Vendor modules should not be dynamically imported
    if (moduleName.includes('vendor') || moduleName.includes('framework')) {
      return false
    }
    
    // Large framework modules should not be dynamically imported
    if (moduleName.includes('react') || moduleName.includes('vue') || moduleName.includes('angular')) {
      return false
    }
    
    // Small utility modules can be dynamically imported
    return true
  },

  /**
   * Generate chunk hash for cache busting
   */
  generateChunkHash: (chunkName: string): string => {
    return btoa(chunkName + Date.now()).replace(/[^a-zA-Z0-9]/g, '')
  }
}