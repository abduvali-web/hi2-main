/**
 * Mobile-Specific Responsive Design Improvements
 * Provides comprehensive mobile optimization utilities and components
 */

import React from 'react'

export interface TouchGestureConfig {
  /** Enable swipe gestures */
  swipeEnabled?: boolean
  /** Enable pinch-to-zoom */
  pinchEnabled?: boolean
  /** Enable long press */
  longPressEnabled?: boolean
  /** Long press delay in ms */
  longPressDelay?: number
  /** Swipe threshold in pixels */
  swipeThreshold?: number
  /** Swipe velocity threshold */
  swipeVelocity?: number
}

export interface ResponsiveBreakpoints {
  xs: number // 0-575px
  sm: number // 576-767px
  md: number // 768-991px
  lg: number // 992-1199px
  xl: number // 1200-1399px
  xxl: number // 1400px+
}

export interface MobileViewportInfo {
  /** Current viewport width */
  width: number
  /** Current viewport height */
  height: number
  /** Current breakpoint */
  breakpoint: keyof ResponsiveBreakpoints
  /** Is mobile viewport */
  isMobile: boolean
  /** Is tablet viewport */
  isTablet: boolean
  /** Is desktop viewport */
  isDesktop: boolean
  /** Device orientation */
  orientation: 'portrait' | 'landscape'
  /** Touch capability */
  isTouch: boolean
  /** Device pixel ratio */
  pixelRatio: number
}

/**
 * Mobile Viewport Manager
 * Manages responsive breakpoints and mobile detection
 */
export class MobileViewportManager {
  private static instance: MobileViewportManager
  private breakpoints: ResponsiveBreakpoints = {
    xs: 0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1400
  }
  
  private listeners: Set<(info: MobileViewportInfo) => void> = new Set()
  private resizeTimeout: NodeJS.Timeout | null = null

  static getInstance(): MobileViewportManager {
    if (!MobileViewportManager.instance) {
      MobileViewportManager.instance = new MobileViewportManager()
    }
    return MobileViewportManager.instance
  }

  private constructor() {
    if (typeof window !== 'undefined') {
      this.setupEventListeners()
      this.notifyListeners()
    }
  }

  /**
   * Setup event listeners for viewport changes
   */
  private setupEventListeners() {
    window.addEventListener('resize', this.handleResize.bind(this))
    window.addEventListener('orientationchange', this.handleOrientationChange.bind(this))
  }

  /**
   * Handle window resize events
   */
  private handleResize() {
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout)
    }
    
    this.resizeTimeout = setTimeout(() => {
      this.notifyListeners()
    }, 150) // Debounce resize events
  }

  /**
   * Handle orientation change events
   */
  private handleOrientationChange() {
    setTimeout(() => {
      this.notifyListeners()
    }, 100) // Allow time for orientation change to complete
  }

  /**
   * Get current viewport information
   */
  getCurrentViewportInfo(): MobileViewportInfo {
    if (typeof window === 'undefined') {
      return {
        width: 1024,
        height: 768,
        breakpoint: 'md',
        isMobile: false,
        isTablet: false,
        isDesktop: true,
        orientation: 'landscape',
        isTouch: false,
        pixelRatio: 1
      }
    }

    const width = window.innerWidth
    const height = window.innerHeight
    const breakpoint = this.getCurrentBreakpoint(width)
    const isMobile = width < this.breakpoints.md
    const isTablet = width >= this.breakpoints.md && width < this.breakpoints.lg
    const isDesktop = width >= this.breakpoints.lg
    const orientation = width > height ? 'landscape' : 'portrait'
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
    const pixelRatio = window.devicePixelRatio || 1

    return {
      width,
      height,
      breakpoint,
      isMobile,
      isTablet,
      isDesktop,
      orientation,
      isTouch,
      pixelRatio
    }
  }

  /**
   * Get current breakpoint based on width
   */
  private getCurrentBreakpoint(width: number): keyof ResponsiveBreakpoints {
    if (width < this.breakpoints.sm) return 'xs'
    if (width < this.breakpoints.md) return 'sm'
    if (width < this.breakpoints.lg) return 'md'
    if (width < this.breakpoints.xl) return 'lg'
    if (width < this.breakpoints.xxl) return 'xl'
    return 'xxl'
  }

  /**
   * Notify all listeners of viewport changes
   */
  private notifyListeners() {
    const info = this.getCurrentViewportInfo()
    this.listeners.forEach(listener => listener(info))
  }

  /**
   * Add viewport change listener
   */
  addListener(listener: (info: MobileViewportInfo) => void) {
    this.listeners.add(listener)
    // Immediately call with current info
    listener(this.getCurrentViewportInfo())
  }

  /**
   * Remove viewport change listener
   */
  removeListener(listener: (info: MobileViewportInfo) => void) {
    this.listeners.delete(listener)
  }

  /**
   * Destroy the manager
   */
  destroy() {
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout)
    }
    window.removeEventListener('resize', this.handleResize.bind(this))
    window.removeEventListener('orientationchange', this.handleOrientationChange.bind(this))
    this.listeners.clear()
  }
}

/**
 * Touch Gesture Manager
 * Handles touch gestures for mobile interactions
 */
export class TouchGestureManager {
  private element: HTMLElement
  private config: Required<TouchGestureConfig>
  private startX = 0
  private startY = 0
  private startTime = 0
  private longPressTimer: NodeJS.Timeout | null = null
  private isLongPress = false

  constructor(element: HTMLElement, config: TouchGestureConfig = {}) {
    this.element = element
    this.config = {
      swipeEnabled: true,
      pinchEnabled: false,
      longPressEnabled: true,
      longPressDelay: 500,
      swipeThreshold: 50,
      swipeVelocity: 0.3,
      ...config
    }
    
    this.setupEventListeners()
  }

  /**
   * Setup touch event listeners
   */
  private setupEventListeners() {
    this.element.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false })
    this.element.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false })
    this.element.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: false })
    this.element.addEventListener('touchcancel', this.handleTouchCancel.bind(this), { passive: false })
  }

  /**
   * Handle touch start
   */
  private handleTouchStart(event: TouchEvent) {
    if (event.touches.length !== 1) return
    
    const touch = event.touches[0]
    this.startX = touch.clientX
    this.startY = touch.clientY
    this.startTime = Date.now()
    this.isLongPress = false
    
    if (this.config.longPressEnabled) {
      this.longPressTimer = setTimeout(() => {
        this.isLongPress = true
        this.dispatchCustomEvent('longpress', {
          x: touch.clientX,
          y: touch.clientY,
          target: event.target
        })
      }, this.config.longPressDelay)
    }
  }

  /**
   * Handle touch move
   */
  private handleTouchMove(event: TouchEvent) {
    if (event.touches.length !== 1) return
    
    // Cancel long press if moved
    if (this.longPressTimer && !this.isLongPress) {
      const touch = event.touches[0]
      const deltaX = Math.abs(touch.clientX - this.startX)
      const deltaY = Math.abs(touch.clientY - this.startY)
      
      if (deltaX > 10 || deltaY > 10) {
        clearTimeout(this.longPressTimer)
        this.longPressTimer = null
      }
    }
  }

  /**
   * Handle touch end
   */
  private handleTouchEnd(event: TouchEvent) {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer)
      this.longPressTimer = null
    }
    
    if (this.isLongPress) return
    
    const touch = event.changedTouches[0]
    const endX = touch.clientX
    const endY = touch.clientY
    const deltaX = endX - this.startX
    const deltaY = endY - this.startY
    const deltaTime = Date.now() - this.startTime
    
    // Check for swipe gesture
    if (this.config.swipeEnabled && Math.abs(deltaX) > this.config.swipeThreshold) {
      const direction = deltaX > 0 ? 'right' : 'left'
      const velocity = Math.abs(deltaX) / deltaTime
      
      if (velocity > this.config.swipeVelocity) {
        this.dispatchCustomEvent('swipe', {
          direction,
          velocity,
          deltaX,
          deltaY,
          target: event.target
        })
      }
    }
    
    // Check for vertical swipe
    if (this.config.swipeEnabled && Math.abs(deltaY) > this.config.swipeThreshold) {
      const direction = deltaY > 0 ? 'down' : 'up'
      const velocity = Math.abs(deltaY) / deltaTime
      
      if (velocity > this.config.swipeVelocity) {
        this.dispatchCustomEvent('swipe', {
          direction,
          velocity,
          deltaX,
          deltaY,
          target: event.target
        })
      }
    }
  }

  /**
   * Handle touch cancel
   */
  private handleTouchCancel() {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer)
      this.longPressTimer = null
    }
  }

  /**
   * Dispatch custom event
   */
  private dispatchCustomEvent(type: string, detail: any) {
    const event = new CustomEvent(type, { detail })
    this.element.dispatchEvent(event)
  }

  /**
   * Destroy the gesture manager
   */
  destroy() {
    this.element.removeEventListener('touchstart', this.handleTouchStart.bind(this))
    this.element.removeEventListener('touchmove', this.handleTouchMove.bind(this))
    this.element.removeEventListener('touchend', this.handleTouchEnd.bind(this))
    this.element.removeEventListener('touchcancel', this.handleTouchCancel.bind(this))
    
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer)
    }
  }
}

/**
 * React Hook for mobile viewport management
 */
export function useMobileViewport() {
  const [viewportInfo, setViewportInfo] = React.useState<MobileViewportInfo>(() => 
    MobileViewportManager.getInstance().getCurrentViewportInfo()
  )

  React.useEffect(() => {
    const manager = MobileViewportManager.getInstance()
    
    const handleViewportChange = (info: MobileViewportInfo) => {
      setViewportInfo(info)
    }
    
    manager.addListener(handleViewportChange)
    
    return () => {
      manager.removeListener(handleViewportChange)
    }
  }, [])

  return viewportInfo
}

/**
 * React Hook for touch gestures
 */
export function useTouchGestures(
  elementRef: React.RefObject<HTMLElement>,
  config: TouchGestureConfig = {}
) {
  const gestureManagerRef = React.useRef<TouchGestureManager | null>(null)

  React.useEffect(() => {
    if (elementRef.current) {
      gestureManagerRef.current = new TouchGestureManager(elementRef.current, config)
      
      return () => {
        gestureManagerRef.current?.destroy()
      }
    }
  }, [elementRef.current])

  React.useEffect(() => {
    return () => {
      gestureManagerRef.current?.destroy()
    }
  }, [])
}

/**
 * Utility functions for mobile optimizations
 */
export const MobileUtils = {
  /**
   * Check if device is mobile
   */
  isMobile(): boolean {
    return typeof window !== 'undefined' && 
           window.innerWidth < 768
  },

  /**
   * Check if device supports touch
   */
  isTouchDevice(): boolean {
    return typeof window !== 'undefined' && 
           ('ontouchstart' in window || navigator.maxTouchPoints > 0)
  },

  /**
   * Get safe area for mobile devices
   */
  getSafeArea(): { top: number; right: number; bottom: number; left: number } {
    if (typeof window === 'undefined' || !window.CSS.supports('env(safe-area-inset-top)')) {
      return { top: 0, right: 0, bottom: 0, left: 0 }
    }
    
    const style = getComputedStyle(document.documentElement)
    return {
      top: parseInt(style.getPropertyValue('env(safe-area-inset-top)') || '0'),
      right: parseInt(style.getPropertyValue('env(safe-area-inset-right)') || '0'),
      bottom: parseInt(style.getPropertyValue('env(safe-area-inset-bottom)') || '0'),
      left: parseInt(style.getPropertyValue('env(safe-area-inset-left)') || '0')
    }
  },

  /**
   * Prevent zoom on input focus (iOS)
   */
  preventInputZoom(): void {
    if (typeof window === 'undefined') return
    
    const meta = document.querySelector('meta[name="viewport"]')
    if (meta) {
      meta.setAttribute('content', 
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no'
      )
    }
  },

  /**
   * Enable smooth scrolling for mobile
   */
  enableSmoothScrolling(): void {
    if (typeof window === 'undefined') return
    
    document.documentElement.style.scrollBehavior = 'smooth'
    
    // Fix iOS momentum scrolling
    const style = document.createElement('style')
    style.textContent = `
      body {
        -webkit-overflow-scrolling: touch;
        overflow-scrolling: touch;
      }
    `
    document.head.appendChild(style)
  },

  /**
   * Optimize images for mobile
   */
  optimizeImagesForMobile(): void {
    if (typeof window === 'undefined') return
    
    const images = document.querySelectorAll('img')
    images.forEach(img => {
      // Add loading="lazy" for better performance
      if (!img.hasAttribute('loading')) {
        img.setAttribute('loading', 'lazy')
      }
      
      // Ensure images have proper dimensions
      if (!img.hasAttribute('width') || !img.hasAttribute('height')) {
        img.style.maxWidth = '100%'
        img.style.height = 'auto'
      }
    })
  },

  /**
   * Get mobile-specific CSS classes
   */
  getMobileClasses(breakpoint: keyof ResponsiveBreakpoints): string {
    const baseClasses = {
      xs: 'max-w-xs',
      sm: 'max-w-sm',
      md: 'max-w-md',
      lg: 'max-w-lg',
      xl: 'max-w-xl',
      xxl: 'max-w-xxl'
    }
    
    return baseClasses[breakpoint] || 'max-w-md'
  },

  /**
   * Get responsive spacing
   */
  getResponsiveSpacing(base: number, breakpoint: keyof ResponsiveBreakpoints): number {
    const multipliers = {
      xs: 0.75,
      sm: 0.875,
      md: 1,
      lg: 1.125,
      xl: 1.25,
      xxl: 1.5
    }
    
    return base * (multipliers[breakpoint] || 1)
  },

  /**
   * Check if viewport is in landscape mode
   */
  isLandscape(): boolean {
    return typeof window !== 'undefined' && window.innerWidth > window.innerHeight
  },

  /**
   * Get optimal touch target size (44px minimum)
   */
  getTouchTargetSize(size: 'sm' | 'md' | 'lg' = 'md'): string {
    const sizes = {
      sm: 'min-w-[44px] min-h-[44px]',
      md: 'min-w-[48px] min-h-[48px]',
      lg: 'min-w-[52px] min-h-[52px]'
    }
    
    return sizes[size]
  }
}

/**
 * Higher-order component for mobile optimization
 */
export function withMobileOptimization<P extends object>(
  Component: React.ComponentType<P>
) {
  return React.forwardRef<any, P>((props, ref) => {
    const viewportInfo = useMobileViewport()
    
    const mobileProps = React.useMemo(() => ({
      ...props,
      'data-mobile': viewportInfo.isMobile,
      'data-tablet': viewportInfo.isTablet,
      'data-desktop': viewportInfo.isDesktop,
      'data-touch': viewportInfo.isTouch,
      'data-orientation': viewportInfo.orientation
    }), [viewportInfo])
    
    return React.createElement(Component, {
      ...mobileProps,
      ref
    })
  })
}

/**
 * Enhanced mobile gesture detection and optimization
 */
export class MobileGestureDetector {
  private static instance: MobileGestureDetector
  private gestures: Map<string, Function[]> = new Map()
  private touchStart: { x: number; y: number; time: number } | null = null

  static getInstance(): MobileGestureDetector {
    if (!MobileGestureDetector.instance) {
      MobileGestureDetector.instance = new MobileGestureDetector()
    }
    return MobileGestureDetector.instance
  }

  private constructor() {
    this.setupGestureListeners()
  }

  private setupGestureListeners() {
    if (typeof window === 'undefined') return

    // Touch events
    window.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false })
    window.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false })
    window.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: false })
    
    // Mouse events for desktop testing
    window.addEventListener('mousedown', this.handleMouseDown.bind(this))
    window.addEventListener('mousemove', this.handleMouseMove.bind(this))
    window.addEventListener('mouseup', this.handleMouseUp.bind(this))
  }

  private handleTouchStart(event: TouchEvent) {
    if (event.touches.length === 1) {
      const touch = event.touches[0]
      this.touchStart = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now()
      }
    }
  }

  private handleTouchMove(event: TouchEvent) {
    if (!this.touchStart) return
    
    const touch = event.touches[0]
    const deltaX = touch.clientX - this.touchStart.x
    const deltaY = touch.clientY - this.touchStart.y
    const deltaTime = Date.now() - this.touchStart.time
    
    // Detect swipe gestures
    if (Math.abs(deltaX) > 50 && deltaTime < 500) {
      const direction = deltaX > 0 ? 'right' : 'left'
      this.triggerGesture('swipe', { direction, deltaX, deltaY })
    }
    
    if (Math.abs(deltaY) > 50 && deltaTime < 500) {
      const direction = deltaY > 0 ? 'down' : 'up'
      this.triggerGesture('swipe', { direction, deltaX, deltaY })
    }
  }

  private handleTouchEnd(event: TouchEvent) {
    if (!this.touchStart) return
    
    const deltaTime = Date.now() - this.touchStart.time
    const touch = event.changedTouches[0]
    const deltaX = Math.abs(touch.clientX - this.touchStart.x)
    const deltaY = Math.abs(touch.clientY - this.touchStart.y)
    
    // Detect tap gesture
    if (deltaX < 10 && deltaY < 10 && deltaTime < 200) {
      this.triggerGesture('tap', { x: touch.clientX, y: touch.clientY })
    }
    
    // Detect long press
    if (deltaTime > 500) {
      this.triggerGesture('longpress', { x: touch.clientX, y: touch.clientY })
    }
    
    this.touchStart = null
  }

  private handleMouseDown(event: MouseEvent) {
    this.touchStart = {
      x: event.clientX,
      y: event.clientY,
      time: Date.now()
    }
  }

  private handleMouseMove(event: MouseEvent) {
    if (!this.touchStart) return
    // Similar to touch move logic
  }

  private handleMouseUp(event: MouseEvent) {
    if (!this.touchStart) return
    // Similar to touch end logic
    this.touchStart = null
  }

  private triggerGesture(type: string, data: any) {
    const handlers = this.gestures.get(type) || []
    handlers.forEach(handler => handler(data))
  }

  on(type: string, handler: Function) {
    if (!this.gestures.has(type)) {
      this.gestures.set(type, [])
    }
    this.gestures.get(type)!.push(handler)
  }

  off(type: string, handler: Function) {
    const handlers = this.gestures.get(type) || []
    const index = handlers.indexOf(handler)
    if (index > -1) {
      handlers.splice(index, 1)
    }
  }

  destroy() {
    if (typeof window === 'undefined') return
    
    window.removeEventListener('touchstart', this.handleTouchStart.bind(this))
    window.removeEventListener('touchmove', this.handleTouchMove.bind(this))
    window.removeEventListener('touchend', this.handleTouchEnd.bind(this))
    window.removeEventListener('mousedown', this.handleMouseDown.bind(this))
    window.removeEventListener('mousemove', this.handleMouseMove.bind(this))
    window.removeEventListener('mouseup', this.handleMouseUp.bind(this))
    
    this.gestures.clear()
  }
}

/**
 * Responsive image optimization for mobile
 */
export class MobileImageOptimizer {
  private static instance: MobileImageOptimizer
  private imageCache: Map<string, HTMLImageElement> = new Map()

  static getInstance(): MobileImageOptimizer {
    if (!MobileImageOptimizer.instance) {
      MobileImageOptimizer.instance = new MobileImageOptimizer()
    }
    return MobileImageOptimizer.instance
  }

  private constructor() {
    this.setupImageOptimization()
  }

  private setupImageOptimization() {
    if (typeof window === 'undefined') return

    // Optimize existing images
    this.optimizeImages()
    
    // Observe new images
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const images = (node as Element).querySelectorAll('img')
            this.optimizeImageList(Array.from(images))
          }
        })
      })
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true
    })
  }

  private optimizeImages() {
    const images = document.querySelectorAll('img')
    this.optimizeImageList(Array.from(images))
  }

  private optimizeImageList(images: Element[]) {
    images.forEach((img) => {
      const image = img as HTMLImageElement
      
      // Add loading="lazy" for better performance
      if (!image.hasAttribute('loading')) {
        image.setAttribute('loading', 'lazy')
      }
      
      // Ensure proper dimensions for CLS prevention
      if (!image.hasAttribute('width') || !image.hasAttribute('height')) {
        const rect = image.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          image.setAttribute('width', Math.round(rect.width).toString())
          image.setAttribute('height', Math.round(rect.height).toString())
        }
      }
      
      // Add responsive srcset for different screen sizes
      if (!image.hasAttribute('srcset') && image.src) {
        this.generateSrcSet(image)
      }
      
      // Optimize for high DPI displays
      this.optimizeForHighDPI(image)
    })
  }

  private generateSrcSet(image: HTMLImageElement) {
    if (!image.src) return
    
    const baseSrc = image.src
    const extensions = ['@2x', '@3x']
    const srcset = [baseSrc]
    
    extensions.forEach((ext) => {
      const highDpiSrc = baseSrc.replace(/\.(jpg|jpeg|png|gif|webp)$/i, ext + '.$1')
      srcset.push(`${highDpiSrc} ${ext.replace('@', '')}`)
    })
    
    image.setAttribute('srcset', srcset.join(', '))
  }

  private optimizeForHighDPI(image: HTMLImageElement) {
    const devicePixelRatio = window.devicePixelRatio || 1
    
    if (devicePixelRatio > 1) {
      image.style.imageRendering = 'crisp-edges'
      image.style.imageResolution = 'from-image 300dpi'
    }
  }

  preloadCriticalImages(imageUrls: string[]) {
    imageUrls.forEach((url, index) => {
      const link = document.createElement('link')
      link.rel = 'preload'
      link.as = 'image'
      link.href = url
      document.head.appendChild(link)
    })
  }

  destroy() {
    this.imageCache.clear()
  }
}

/**
 * Mobile performance optimization utilities
 */
export const MobilePerformanceUtils = {
  /**
   * Optimize animations for mobile devices
   */
  optimizeAnimations: () => {
    const style = document.createElement('style')
    style.textContent = `
      @media (max-width: 768px) {
        * {
          animation-duration: 0.3s !important;
          animation-timing-function: ease-out !important;
          transition-duration: 0.2s !important;
          transition-timing-function: ease-out !important;
        }
        
        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      }
    `
    document.head.appendChild(style)
  },

  /**
   * Optimize scrolling for mobile
   */
  optimizeScrolling: () => {
    if ('scrollBehavior' in document.documentElement.style) {
      document.documentElement.style.scrollBehavior = 'smooth'
    }
    
    // Enable momentum scrolling on iOS
    const style = document.createElement('style')
    style.textContent = `
      @supports (-webkit-overflow-scrolling: touch) {
        * {
          -webkit-overflow-scrolling: touch;
        }
      }
    `
    document.head.appendChild(style)
  },

  /**
   * Optimize viewport for mobile devices
   */
  optimizeViewport: () => {
    const viewport = document.querySelector('meta[name="viewport"]')
    if (viewport) {
      viewport.setAttribute('content',
        'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes, viewport-fit=cover'
      )
    }
  },

  /**
   * Add safe area support for notched displays
   */
  addSafeAreaSupport: () => {
    const style = document.createElement('style')
    style.textContent = `
      @supports (padding: max(0px)) {
        body {
          padding-left: env(safe-area-inset-left);
          padding-right: env(safe-area-inset-right);
          padding-top: env(safe-area-inset-top);
          padding-bottom: env(safe-area-inset-bottom);
        }
      }
    `
    document.head.appendChild(style)
  },

  /**
   * Optimize touch interactions
   */
  optimizeTouchInteractions: () => {
    const style = document.createElement('style')
    style.textContent = `
      button, a, input, select, textarea, [role="button"], [role="link"] {
        min-height: 44px;
        min-width: 44px;
        touch-action: manipulation;
      }
      
      @media (hover: none) and (pointer: coarse) {
        button, a, input, select, textarea, [role="button"], [role="link"] {
          padding: 12px;
        }
      }
    `
    document.head.appendChild(style)
  }
}

/**
 * React Hook for enhanced mobile optimizations
 */
export function useEnhancedMobileOptimizations() {
  React.useEffect(() => {
    const gestureDetector = MobileGestureDetector.getInstance()
    const imageOptimizer = MobileImageOptimizer.getInstance()
    
    // Apply mobile optimizations
    MobilePerformanceUtils.optimizeAnimations()
    MobilePerformanceUtils.optimizeScrolling()
    MobilePerformanceUtils.optimizeViewport()
    MobilePerformanceUtils.addSafeAreaSupport()
    MobilePerformanceUtils.optimizeTouchInteractions()
    
    return () => {
      gestureDetector.destroy()
      imageOptimizer.destroy()
    }
  }, [])
}