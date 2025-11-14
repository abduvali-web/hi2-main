/**
 * Image Optimization with Next.js Image and Lazy Loading
 * Provides comprehensive image optimization utilities for better performance
 */

import Image from 'next/image'

export interface ImageOptimizationConfig {
  /** Image quality settings */
  quality?: number
  /** Image format priority */
  format?: 'webp' | 'avif' | 'jpg' | 'png'
  /** Enable responsive images */
  responsive: boolean
  /** Enable lazy loading */
  lazy: boolean
  /** Enable blur placeholder */
  placeholder?: 'blur' | 'empty'
  /** Image sizes for different screen densities */
  sizes?: string
  /** Device pixel ratio */
  devicePixelRatio?: number
}

export interface ImageSizes {
  /** Small screens */
  sm: string
  /** Medium screens */
  md: string
  /** Large screens */
  lg: string
  /** Extra large screens */
  xl: string
}

export interface OptimizedImageProps {
  /** Image source */
  src: string
  /** Image alt text */
  alt: string
  /** Image width */
  width?: number
  /** Image height */
  height?: number
  /** Image priority */
  priority?: boolean
  /** Image quality */
  quality?: number
  /** Image format */
  format?: 'webp' | 'avif' | 'jpg' | 'png'
  /** Responsive image sizes */
  sizes?: string
  /** Device pixel ratio */
  devicePixelRatio?: number
  /** Loading strategy */
  loading?: 'lazy' | 'eager'
  /** Placeholder style */
  placeholder?: 'blur' | 'empty'
}

/**
 * Image Optimizer
 * Optimizes images for better performance and user experience
 */
export class ImageOptimizer {
  private static instance: ImageOptimizer
  private config: Required<ImageOptimizationConfig>
  private imageSizes: ImageSizes = {
    sm: '640w', // 640px at 1x
    md: '768w', // 768px at 1x
    lg: '1024w', // 1024px at 1x
    xl: '1280w', // 1280px at 1x
    '2xl': '1536w' // 1536px at 1x
  }

  static getInstance(): ImageOptimizer {
    if (!ImageOptimizer.instance) {
      ImageOptimizer.instance = new ImageOptimizer()
    }
    return ImageOptimizer.instance
  }

  private constructor(config: ImageOptimizationConfig = {}) {
    this.config = {
      quality: 80,
      format: 'webp',
      responsive: true,
      lazy: true,
      placeholder: 'blur',
      ...config
    }
  }

  /**
   * Generate responsive image sizes
   */
  private generateResponsiveSizes(src: string, baseWidth: number, baseHeight: number): string {
    const aspectRatio = baseHeight / baseWidth
    const sizes = []
    
    // Generate sizes for different breakpoints
    Object.entries(this.imageSizes).forEach(([breakpoint, width]) => {
      const height = Math.round(width * aspectRatio)
      sizes.push(`${breakpoint} ${width}w ${height}h`)
    })
    
    return sizes.join(', ')
  }

  /**
   * Generate optimized image props
   */
  private generateImageProps(src: string, alt: string, options: Partial<OptimizedImageProps> = {}): OptimizedImageProps {
    const {
      src,
      alt,
      width: options.width,
      height: options.height,
      quality: this.config.quality || 80,
      format: this.config.format || 'webp',
      responsive: this.config.responsive,
      lazy: this.config.lazy,
      placeholder: this.config.placeholder || 'blur',
      sizes: options.sizes || this.generateResponsiveSizes(src, 800, 600),
      priority: options.priority || false,
      devicePixelRatio: options.devicePixelRatio || window.devicePixelRatio || 1
    }
    
    // Add blur placeholder if needed
    if (this.config.placeholder === 'blur' && !options.sizes) {
      const blurDataURL = this.generateBlurPlaceholder(20, 20)
      return {
        ...imageProps,
        placeholder: 'blur',
        placeholderBlur: blurDataURL,
        placeholder: 'blur'
      }
    }
    
    return imageProps
  }

  /**
   * Generate blur placeholder
   */
  private generateBlurPlaceholder(width: number, height: number): string {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    
    // Create gradient blur
    const gradient = ctx.createLinearGradient(0, 0, width, 0)
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.2)')
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
    
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
    
    return canvas.toDataURL('image/webp', 0.8)
  }

  /**
   * Get image format based on browser support
   */
  private getOptimalFormat(): 'webp' | 'avif' | 'jpg' | 'png' {
    // Check browser support for modern formats
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    
    if (!ctx) return 'jpeg'
    
    // Check WebP support
    const webpSupport = canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp')
    
    if (webpSupport) {
      return 'webp'
    }
    
    // Check AVIF support
    const avifSupport = canvas.toDataURL('image/avif', 0.8).startsWith('data:image/avif')
    
    if (avifSupport) {
      return 'avif'
    }
    
    // Default to WebP for modern browsers
    return this.config.format || 'webp'
  }

  /**
   * Optimize image for delivery
   */
  optimizeForDelivery(src: string, alt: string, options: Partial<OptimizedImageProps> = {}): OptimizedImageProps {
    const imageProps = this.generateImageProps(src, alt, {
      ...options,
      quality: 85, // Higher quality for delivery images
      format: this.getOptimalFormat(),
      loading: 'eager' // Load important images immediately
      priority: true // Higher priority for above-the-fold images
    })
    
    return imageProps
  }

  /**
   * Create low-quality placeholder
   */
  private createLowQualityPlaceholder(width: number, height: number): string {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    
    // Create simple gray placeholder
    ctx.fillStyle = '#e5e7eb'
    ctx.fillRect(0, 0, width, height)
    
    return canvas.toDataURL('image/jpeg', 0.3)
  }

  /**
   * Preload critical images
   */
  preloadCriticalImages(imageUrls: string[]): void {
    imageUrls.forEach(url => {
      const link = document.createElement('link')
      link.rel = 'preload'
      link.as = 'image'
      link.href = url
      link.crossOrigin = 'anonymous'
      document.head.appendChild(link)
    })
  }

  /**
   * Setup lazy loading with Intersection Observer
   */
  setupLazyLoading(): void {
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target as HTMLImageElement
            if (img.dataset.src) {
              img.src = img.dataset.src
              img.classList.remove('lazy')
              img.classList.add('loaded')
            }
          }
        })
      })
      
      // Observe all images with lazy loading
      document.querySelectorAll('img[data-src]').forEach(img => {
        imageObserver.observe(img)
      })
    }
  }

  /**
   * Optimize all images on page
   */
  optimizePageImages(): void {
    const images = document.querySelectorAll('img:not([data-optimized])')
    
    images.forEach(img => {
      const src = img.src
      const alt = img.alt || ''
      
      // Skip external images
      if (src.startsWith('http')) return
      
      // Convert to Next.js Image component
      const nextImg = document.createElement('div')
      nextImg.innerHTML = `
        <picture>
          <source srcSet="${this.generateResponsiveSizes(src, img.naturalWidth || 800, img.naturalHeight || 600)}" type="image/webp" />
          <source srcSet="${this.generateResponsiveSizes(src, img.naturalWidth || 800, img.naturalHeight || 600)}" type="image/jpeg" />
          <img src="${src}" alt="${alt}" loading="lazy" />
        </picture>
      `
      
      img.parentNode?.replaceChild(nextImg)
    })
  }

  /**
   * Generate srcset for responsive images
   */
  private generateSrcSet(src: string, naturalWidth: number, naturalHeight: number): string {
    const sizes = this.generateResponsiveSizes(src, naturalWidth, naturalHeight)
    return sizes.map(size => `${src}?w=${size.width}&h=${size.height}&q=80 ${size.format}`)
      .join(', ')
  }

  /**
   * Check if image needs optimization
   */
  private needsOptimization(img: HTMLImageElement): boolean {
    const src = img.src
    const isExternal = src.startsWith('http')
    const isLarge = img.naturalWidth > 1024 || img.naturalHeight > 1024
    const isUnoptimized = !img.hasAttribute('data-optimized') && !img.hasAttribute('loading')
    
    return !isExternal && (isLarge || isUnoptimized)
  }

  /**
   * Apply optimization attributes to image
   */
  private optimizeImage(img: HTMLImageElement): void {
    if (this.needsOptimization(img)) {
      const src = img.src
      const alt = img.alt || ''
      const naturalWidth = img.naturalWidth || 800
      const naturalHeight = img.naturalHeight || 600
      
      // Generate responsive srcset
      const srcset = this.generateSrcSet(src, naturalWidth, naturalHeight)
      
      // Replace with optimized Next.js Image
      const nextImg = document.createElement('div')
      nextImg.innerHTML = `
        <picture>
          <source srcset="${srcset}" type="image/webp" />
          <source srcset="${srcset}" type="image/jpeg" />
          <img src="${src}" alt="${alt}" loading="lazy" data-optimized="true" />
        </picture>
      `
      
      img.parentNode?.replaceChild(nextImg)
    }
  }
}

/**
 * React Hook for image optimization
 */
export function useImageOptimization(config: ImageOptimizationConfig = {}) {
  const optimizer = React.useMemo(() => {
    return new ImageOptimizer(config)
  }, [config])
  
  React.useEffect(() => {
    optimizer.setupLazyLoading()
    optimizer.optimizePageImages()
  }, [optimizer])
  
  return {
    optimizeForDelivery: optimizer.optimizeForDelivery.bind(optimizer),
    optimizeImage: optimizer.optimizeImage.bind(optimizer),
    preloadCriticalImages: optimizer.preloadCriticalImages.bind(optimizer),
    setupLazyLoading: optimizer.setupLazyLoading.bind(optimizer)
  }
}

/**
 * Utility functions for image optimization
 */
export const ImageOptimizationUtils = {
  /**
   * Convert image to WebP format
   */
  convertToWebP(file: File, quality: number = 80): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()
      
      img.onload = () => {
        canvas.width = img.width
        canvas.height = img.height
        ctx.drawImage(img, 0, 0)
        
        canvas.toBlob((blob) => {
          resolve(new Blob([blob], { type: 'image/webp' }))
        })
      }
      
      img.src = URL.createObjectURL(canvas)
      img.onload = null
      }
      
      img.onerror = () => {
        reject(new Error('Failed to convert image to WebP'))
      }
      
      img.src = file
    })
  },

  /**
   * Generate responsive image srcset
   */
  generateSrcSet: (
    baseUrl: string,
    imageName: string,
    widths: number[],
    format: string = 'webp'
  ) => {
    return widths
      .map(width => `${baseUrl}/${imageName}-${width}w.${format}`)
      .join(', ')
  },

  /**
   * Create picture element with multiple sources
   */
  createPictureElement: (
    src: string,
    alt: string,
    widths: number[],
    formats: string[] = ['webp', 'jpg']
  ) => {
    const sources = widths.flatMap(width => 
      formats.map(format => ({
        srcset: `${src}?w=${width}&q=80 ${format}`,
        type: `image/${format}`
      }))
    )
    
    return (
      <picture>
        {sources.map((source, index) => (
          <source key={`${format}-${index}`} {...source} />
        ))}
        <img 
          src={src} 
          alt={alt}
          loading="lazy"
          sizes={widths.map(w => `${w}w`).join(', ')}
        />
      </picture>
    )
  },

  /**
   * Check image format support
   */
  isFormatSupported: (format: string): boolean => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    
    if (!ctx) return false
    
    switch (format) {
      case 'webp':
        return canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp')
      case 'avif':
        return canvas.toDataURL('image/avif', 0.8).startsWith('data:image/avif')
      case 'jpg':
      case 'jpeg':
        return true
      case 'png':
        return true
      default:
        return true
    }
  }
}