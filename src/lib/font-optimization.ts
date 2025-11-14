/**
 * Font Optimization and Loading Strategies
 * Provides comprehensive font optimization and loading utilities for better performance
 */

export interface FontConfig {
  /** Font display strategy */
  display: 'swap' | 'fallback' | 'optional' | 'block'
  /** Font loading strategy */
  loading: 'block' | 'swap' | 'async' | 'preload'
  /** Font format */
  format: 'woff2' | 'woff' | 'ttf' | 'eot'
  /** Font subsetting */
  fontDisplay: 'normal' | 'italic' | 'oblique'
  /** Font stretch */
  stretch: 'normal' | 'condensed' | 'expanded' | 'semi-condensed' | 'extra-condensed' | 'ultra-condensed'
  /** Font weight */
  weight: '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900'
  /** Font variant */
  style: 'normal' | 'italic' | 'oblique'
}

export interface FontMetrics {
  /** Font family */
  family: string
  /** Font size */
  size: number
  /** Font weight */
  weight: number
  /** Font style */
  style: string
  /** Font display */
  display: string
  /** Font stretch */
  stretch: number
  /** Loading time */
  loadTime: number
  /** Render time */
  renderTime: number
}

/**
 * Font Optimizer
 * Optimizes fonts for better performance and loading
 */
export class FontOptimizer {
  private static instance: FontOptimizer
  private config: Required<FontConfig>
  private loadedFonts: Map<string, FontMetrics> = new Map()
  private fontFace: Map<string, FontFace> = new Map()

  static getInstance(): FontOptimizer {
    if (!FontOptimizer.instance) {
      FontOptimizer.instance = new FontOptimizer()
    }
    return FontOptimizer.instance
  }

  private constructor(config: FontConfig = {}) {
    this.config = {
      display: 'swap',
      loading: 'block',
      format: 'woff2',
      fontDisplay: 'normal',
      ...config
    }
    
    this.setupFontLoading()
  }

  /**
   * Setup font loading optimization
   */
  private setupFontLoading() {
    // Add font-display CSS
    const style = document.createElement('style')
    style.textContent = `
      @font-face {
        font-display: swap;
        font-family: 'Inter', 'Roboto', 'Open Sans', sans-serif;
        src: local('Inter'), local('Roboto'), local('Open Sans'), url('/fonts/inter-var.woff2') format('woff2');
      }
    `
    document.head.appendChild(style)
  }

  /**
   * Load font with metrics
   */
  private loadFontWithMetrics(family: string, src: string, weight: number = 400): Promise<FontMetrics> {
    return new Promise((resolve, reject) => {
      const font = new FontFace(family, src)
      
      font.load = () => {
        const metrics = {
          family,
          size: 16,
          weight,
          style: 'normal',
          display: 'swap',
          loadTime: performance.now()
        }
        
        resolve(metrics)
      }
      
      font.onerror = () => {
        reject(new Error(`Failed to load font: ${family}`))
      }
    })
  }

  /**
   * Create font face
   */
  private createFontFace(family: string, src: string, weight: number = 400): FontFace {
    return {
      family,
      src: `url('${src}') format('woff2')`,
      weight,
      style: 'normal',
      display: 'swap'
    }
  }

  /**
   * Optimize font for web
   */
  private optimizeFont(font: FontMetrics): void {
    const fontFace = this.createFontFace(font.family, font.src, font.weight)
    this.fontFace.set(font.family, fontFace)
    
    // Add to document
    document.fonts.add(fontFace)
  }

  /**
   * Get font metrics
   */
  private getFontMetrics(font: FontFace): FontMetrics {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    
    if (!ctx) return {
      family: font.family,
      size: 16,
      weight: font.weight,
      style: font.style,
      display: font.display,
      loadTime: font.loadTime,
      renderTime: font.renderTime
    }
    
    // Measure font
    ctx.font = `${font.weight} ${font.style} ${font.family}`
    ctx.fillStyle = '#000000'
    ctx.fillText('Aa', 0, 0)
    
    const metrics = ctx.measureText('Aa')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    return metrics
  }

  /**
   * Preload critical fonts
   */
  preloadCriticalFonts(fontFamilies: string[]): void {
    fontFamilies.forEach(family => {
      const link = document.createElement('link')
      link.rel = 'preload'
      link.href = `/fonts/${family.toLowerCase().replace(/\s+/g, '-')}-var.woff2`
      link.as = 'font'
      link.type = 'font/woff2'
      link.crossOrigin = 'anonymous'
      document.head.appendChild(link)
    })
  }

  /**
   * Setup font loading observer
   */
  private setupFontLoadingObserver(): void {
    if ('fonts' in document) {
      const fontObserver = new FontFaceObserver()
      
      document.fonts.addEventListener('loading', (event) => {
        const fontFace = (event.target as FontFace)
        if (fontFace) {
          this.loadFontWithMetrics(fontFace.family, fontFace.src, fontFace.weight)
            .then(metrics => {
              this.loadedFonts.set(fontFace.family, metrics)
            })
        }
      })
      
      this.fontFace = fontObserver
    }
  }

  /**
   * Get loaded fonts
   */
  getLoadedFonts(): Map<string, FontMetrics> {
    return new Map(this.loadedFonts)
  }

  /**
   * Generate font loading CSS
   */
  generateFontLoadingCSS(fonts: string[]): string {
    const fontFaces = fonts.map(font => 
      `@font-face {
        font-family: '${font.family}';
        src: local('${font}'), url('/fonts/${font.toLowerCase().replace(/\s+/g, '-')}-var.woff2') format('woff2');
        font-display: swap;
      }
    `
    
    return fontFaces.join('\n')
  }

  /**
   * Destroy font optimizer
   */
  destroy() {
    this.loadedFonts.clear()
    this.fontFace.clear()
  }
}

/**
 * React Hook for font optimization
 */
export function useFontOptimization(config: FontConfig = {}) {
  const optimizer = React.useMemo(() => {
    const instance = FontOptimizer.getInstance()
    return new FontOptimizer(config)
  }, [config])
  
  React.useEffect(() => {
    optimizer.preloadCriticalFonts(['Inter', 'Roboto', 'Open Sans'])
  }, [optimizer])
  
  return {
    preloadCriticalFonts: optimizer.preloadCriticalFonts.bind(optimizer),
    loadFont: optimizer.loadFontWithMetrics.bind(optimizer),
    getLoadedFonts: optimizer.getLoadedFonts.bind(optimizer),
    generateFontLoadingCSS: optimizer.generateFontLoadingCSS.bind(optimizer)
  }
}

/**
 * Font Loading Utilities
 */
export const FontOptimizationUtils = {
  /**
   * Create font subsetting
   */
  createFontSubsetting(family: string, weight: number, style: string = 'normal', stretch: number = 1): string {
    return `${family}-${weight}-${style}-${stretch}`
  },

  /**
   * Get optimal font format for browser
   */
  getOptimalFormat(): 'woff2' | 'woff' | 'ttf' | 'eot' {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    
    if (!ctx) return 'woff2'
    
    // Check WebP support
    if (canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp')) {
      return 'webp'
    }
    
    // Check AVIF support
    if (canvas.toDataURL('image/avif', 0.8).startsWith('data:image/avif')) {
      return 'avif'
    }
    
    // Check WOFF2 support
    if (canvas.toDataURL('font/woff2', 0.8).startsWith('data:font/woff2')) {
      return 'woff2'
    }
    
    // Default to WOFF2 for modern browsers
    return 'woff2'
  },

  /**
   * Generate font fallback stack
   */
  generateFontStack(families: string[]): string {
    return families.join(', ')
  },

  /**
   * Optimize font loading for performance
   */
  optimizeFontLoading(loading: 'block' | 'swap' | 'async' | 'preload'): string {
    switch (loading) {
      case 'block':
        return 'font-display: block;'
      case 'swap':
        return 'font-display: swap;'
      case 'async':
        return 'font-display: swap; font-loading: auto;'
      case 'preload':
        return 'font-display: swap; font-loading: auto; preload: load;'
      default:
        return 'font-display: swap;'
    }
  }
}