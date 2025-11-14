/**
 * Core Web Vitals Performance Monitoring
 * Provides comprehensive performance monitoring and optimization utilities
 */

export interface WebVitalsMetric {
  /** Metric name */
  name: string
  /** Current value */
  value: number
  /** Target threshold */
  target: number
  /** Current rating */
  rating: 'good' | 'needs-improvement' | 'poor'
  /** Historical values */
  history: number[]
  /** Timestamp */
  timestamp: number
}

export interface PerformanceReport {
  /** Overall performance score */
  score: number
  /** Performance grade */
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  /** Individual metrics */
  metrics: WebVitalsMetric[]
  /** Recommendations */
  recommendations: string[]
  /** Report timestamp */
  timestamp: number
}

export interface PerformanceThresholds {
  /** Largest Contentful Paint (LCP) */
  LCP: { good: 2500, needsImprovement: 4000 }
  /** First Input Delay (FID) */
  FID: { good: 100, needsImprovement: 300 }
  /** First Contentful Paint (FCP) */
  FCP: { good: 1800, needsImprovement: 3000 }
  /** Time to Interactive (TTI) */
  TTI: { good: 100, needsImprovement: 300 }
  /** Cumulative Layout Shift (CLS) */
  CLS: { good: 0.1, needsImprovement: 0.25 }
  /** Largest Contentful Paint (LCP) */
  LCP: { good: 2500, needsImprovement: 4000 }
  /** Speed Index */
  SI: { good: 3.4, needsImprovement: 1.8 }
}

/**
 * Core Web Vitals Monitor
 * Tracks and analyzes web performance metrics
 */
export class WebVitalsMonitor {
  private static instance: WebVitalsMonitor
  private metrics: Map<string, WebVitalsMetric> = new Map()
  private observers: PerformanceObserver[] = []
  private isMonitoring = false
  private reportCallback: ((report: PerformanceReport) => void) | null = null
  private thresholds: PerformanceThresholds = PerformanceThresholds

  static getInstance(thresholds?: PerformanceThresholds): WebVitalsMonitor {
    if (!WebVitalsMonitor.instance) {
      WebVitalsMonitor.instance = new WebVitalsMonitor(thresholds)
    }
    return WebVitalsMonitor.instance
  }

  private constructor(thresholds?: PerformanceThresholds) {
    this.thresholds = { ...PerformanceThresholds, ...thresholds }
    this.setupObservers()
  }

  /**
   * Setup performance observers
   */
  private setupObservers() {
    // Only observe if PerformanceObserver is available
    if (typeof PerformanceObserver !== 'undefined') {
      // Observe LCP
      const lcpObserver = new PerformanceObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.name === 'largest-contentful-paint') {
            this.recordMetric('LCP', entry.startTime, entry.startTime + entry.duration, entry.renderTime || entry.startTime + entry.duration)
          }
        })
      })
      this.observers.push(lcpObserver)
      
      // Observe FID
      const fidObserver = new PerformanceObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.name === 'first-input-delay') {
            this.recordMetric('FID', entry.startTime, entry.processingStart, entry.processingStart + entry.duration)
          }
        })
      })
      this.observers.push(fidObserver)
      
      // Observe CLS
      const clsObserver = new PerformanceObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.name === 'cumulative-layout-shift') {
            this.recordMetric('CLS', entry.startTime, entry.value, entry.value)
          }
        })
      })
      this.observers.push(clsObserver)
      
      // Observe FCP
      const fcpObserver = new PerformanceObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.name === 'first-contentful-paint') {
            this.recordMetric('FCP', entry.startTime, entry.startTime + entry.duration, entry.renderTime || entry.startTime + entry.duration)
          }
        })
      })
      this.observers.push(fcpObserver)
      
      // Observe TTI
      const ttiObserver = new PerformanceObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.name === 'time-to-interactive') {
            this.recordMetric('TTI', entry.startTime, entry.startTime + entry.duration)
          }
        })
      })
      this.observers.push(ttiObserver)
      
      // Observe SI
      const siObserver = new PerformanceObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.name === 'speed-index') {
            this.recordMetric('SI', entry.startTime, entry.value)
          }
        })
      })
      this.observers.push(siObserver)
    }
  }

  /**
   * Start monitoring
   */
  start(reportCallback?: (report: PerformanceReport) => void): void {
    if (this.isMonitoring) return
    
    this.isMonitoring = true
    this.reportCallback = reportCallback || this.generateDefaultReport()
    
    // Start observing
    this.observers.forEach(observer => observer.observe({ type: 'largest-contentful-paint', buffered: true }))
    
    console.log('[WebVitals] Performance monitoring started')
  }

  /**
   * Stop monitoring
   */
  stop(): void {
    if (!this.isMonitoring) return
    
    this.isMonitoring = false
    
    // Stop observing
    this.observers.forEach(observer => observer.disconnect())
    
    // Generate final report
    if (this.reportCallback) {
      const report = this.generateReport()
      this.reportCallback(report)
    }
    
    console.log('[WebVitals] Performance monitoring stopped')
  }

  /**
   * Record a metric
   */
  private recordMetric(name: string, startTime: number, value: number, rating?: string): void {
    const metric: WebVitalsMetric = {
      name,
      value,
      rating: rating || this.getRating(name, value),
      history: this.metrics.get(name)?.history || [],
      timestamp: Date.now()
    }
    
    this.metrics.set(name, metric)
    
    // Log metric for debugging
    console.log(`[WebVitals] ${name}: ${value} (${metric.rating})`)
  }

  /**
   * Get rating for a metric
   */
  private getRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
    const threshold = this.thresholds[name as keyof PerformanceThresholds]
    if (!threshold) return 'good'
    
    if (value <= threshold.good) return 'good'
    if (value <= threshold.needsImprovement) return 'needs-improvement'
    return 'poor'
  }

  /**
   * Generate performance report
   */
  private generateReport(): PerformanceReport {
    const metrics = Array.from(this.metrics.values()).map(([name, metric]) => ({
      name,
      value: metric.value,
      rating: metric.rating,
      history: metric.history,
      timestamp: metric.timestamp
    }))
    
    const score = this.calculateScore(metrics)
    const grade = this.calculateGrade(score)
    
    return {
      score,
      grade,
      metrics,
      recommendations: this.generateRecommendations(metrics),
      timestamp: Date.now()
    }
  }

  /**
   * Calculate overall performance score
   */
  private calculateScore(metrics: WebVitalsMetric[]): number {
    if (metrics.length === 0) return 100
    
    let totalScore = 0
    let weightSum = 0
    
    metrics.forEach(metric => {
      let weight = 1
      let score = 0
      
      // Weight metrics based on importance
      switch (metric.name) {
        case 'LCP':
          weight = 2.5 // Most important for user experience
          break
        case 'FID':
          weight = 2 // Very important for interactivity
          break
        case 'CLS':
          weight = 1.5 // Important for visual stability
          break
        case 'FCP':
          weight = 1 // Important for perceived load time
          break
        case 'TTI':
          weight = 1.5 // Important for interactivity
          break
        case 'SI':
          weight = 0.5 // Less important for overall performance
          break
        default:
          weight = 1
      }
      
      // Calculate score based on rating
      switch (metric.rating) {
        case 'good':
          score += weight * 100
          break
        case 'needs-improvement':
          score += weight * 50
          break
        case 'poor':
          score += weight * 0
          break
      }
      
      totalScore += score
      weightSum += weight
    })
    
    return Math.round((totalScore / weightSum) * 100)
  }

  /**
   * Calculate performance grade
   */
  private calculateGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 90) return 'A'
    if (score >= 80) return 'B'
    if (score >= 70) return 'C'
    if (score >= 60) return 'D'
    if (score >= 50) return 'F'
    return 'F'
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(metrics: WebVitalsMetric[]): string[] {
    const recommendations: string[] = []
    
    metrics.forEach(metric => {
      switch (metric.name) {
        case 'LCP':
          if (metric.value > this.thresholds.LCP.needsImprovement) {
            recommendations.push('Optimize images and reduce render-blocking resources to improve LCP')
          }
          break
          
        case 'FID':
          if (metric.value > this.thresholds.FID.needsImprovement) {
            recommendations.push('Reduce JavaScript execution time and optimize event handlers to improve FID')
          }
          break
          
        case 'CLS':
          if (metric.value > this.thresholds.CLS.needsImprovement) {
            recommendations.push('Avoid unexpected layout shifts and ensure proper element dimensions to improve CLS')
          }
          break
          
        case 'FCP':
          if (metric.value > this.thresholds.FCP.needsImprovement) {
            recommendations.push('Optimize server rendering and implement resource hints to improve FCP')
          }
          break
          
        case 'TTI':
          if (metric.value > this.thresholds.TTI.needsImprovement) {
            recommendations.push('Optimize JavaScript execution and remove render-blocking resources to improve TTI')
          }
          break
          
        case 'SI':
          if (metric.value < this.thresholds.SI.good) {
            recommendations.push('Optimize resource loading and implement caching strategies to improve SI')
          }
          break
      }
    })
    
    return recommendations
  }

  /**
   * Get current metrics
   */
  getMetrics(): WebVitalsMetric[] {
    return Array.from(this.metrics.values())
  }

  /**
   * Get metric by name
   */
  getMetric(name: string): WebVitalsMetric | null {
    return this.metrics.get(name) || null
  }

  /**
   * Get metric history
   */
  getMetricHistory(name: string): WebVitalsMetric[] {
    const metric = this.metrics.get(name)
    return metric ? metric.history : []
  }

  /**
   * Clear all metrics
   */
  clearMetrics(): void {
    this.metrics.clear()
  }
}

/**
 * React Hook for Web Vitals monitoring
 */
export function useWebVitals(options: {
  reportCallback?: (report: PerformanceReport) => void
  thresholds?: PerformanceThresholds
  autoStart?: boolean
} = {}) {
  const monitor = React.useMemo(() => {
    const instance = WebVitalsMonitor.getInstance(options.thresholds)
    return instance
  }, [options.thresholds])
  
  React.useEffect(() => {
    if (options.autoStart && monitor) {
      monitor.start(options.reportCallback)
    }
    
    return () => {
      if (monitor) {
        monitor.stop()
      }
    }
  }, [monitor, options.autoStart, options.reportCallback, options.thresholds])
  
  return {
    monitor,
    start: () => monitor.start(options.reportCallback),
    stop: () => monitor.stop(),
    getMetrics: () => monitor.getMetrics(),
    getMetric: (name: string) => monitor.getMetric(name),
    getMetricHistory: (name: string) => monitor.getMetricHistory(name)
    clearMetrics: () => monitor.clearMetrics()
  }
}

/**
 * Performance optimization utilities
 */
export const PerformanceUtils = {
  /**
   * Measure component render time
   */
  measureRenderTime(componentName: string, renderFunction: () => void): void {
    const startTime = performance.now()
    
    renderFunction()
    
    setTimeout(() => {
      const endTime = performance.now()
      const duration = endTime - startTime
      
      // Report to Web Vitals
      const monitor = WebVitalsMonitor.getInstance()
      if (monitor) {
        monitor.recordMetric('Component Render', startTime, duration, 'good')
      }
    }, 0)
  },

  /**
   * Optimize images for better performance
   */
  optimizeImages(): void {
    const images = document.querySelectorAll('img')
    
    images.forEach(img => {
      // Add loading attribute for lazy loading
      if (!img.hasAttribute('loading')) {
        img.setAttribute('loading', 'lazy')
      }
      
      // Ensure images have proper dimensions
      if (!img.hasAttribute('width') || !img.hasAttribute('height')) {
        img.style.maxWidth = '100%'
        img.style.height = 'auto'
      }
      
      // Use WebP format if supported
      if (img.src.endsWith('.jpg') || img.src.endsWith('.jpeg') || img.src.endsWith('.png')) {
        img.style.imageRendering = 'crisp-edges'
      }
    })
  },

  /**
   * Optimize fonts for better performance
   */
  optimizeFonts(): void {
    // Preload critical fonts
    const fontDisplay = new FontFace('Inter', 'normal', '400', 'swap')
    fontDisplay.display = 'swap'
    fontDisplay.src = '/fonts/inter-var.woff2'
    
    document.fonts.add(fontDisplay)
  },

  /**
   * Implement resource hints for better loading
   */
  addResourceHints(): void {
    const links = document.querySelectorAll('link[rel="preconnect"]')
    
    links.forEach(link => {
      if (!link.hasAttribute('crossorigin')) {
        link.setAttribute('crossorigin', 'anonymous')
      }
    })
  },

  /**
   * Implement lazy loading for images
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
            }
          }
        })
      })
      
      const images = document.querySelectorAll('img[data-src]')
      images.forEach(img => imageObserver.observe(img))
    }
  },

  /**
   * Implement service worker for performance monitoring
   */
  setupPerformanceSW(): void {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').then(registration => {
        registration.addEventListener('message', (event) => {
          if (event.data.type === 'PERFORMANCE_METRIC') {
            console.log('[Performance] Metric received:', event.data.metric)
          }
        })
      })
    }
  }
}

/**
 * Enhanced Web Vitals Monitoring with Real-time Optimization
 */
export class EnhancedWebVitalsMonitor {
  private static instance: EnhancedWebVitalsMonitor
  private observers: PerformanceObserver[] = []
  private metrics: Map<string, WebVitalsMetric> = new Map()
  private performanceBudgets: PerformanceThresholds
  private alertThresholds: Map<string, number> = new Map()
  private isMonitoring = false

  static getInstance(budgets?: PerformanceThresholds): EnhancedWebVitalsMonitor {
    if (!EnhancedWebVitalsMonitor.instance) {
      EnhancedWebVitalsMonitor.instance = new EnhancedWebVitalsMonitor(budgets)
    }
    return EnhancedWebVitalsMonitor.instance
  }

  private constructor(budgets?: PerformanceThresholds) {
    this.performanceBudgets = {
      LCP: { good: 2500, needsImprovement: 4000 },
      FID: { good: 100, needsImprovement: 300 },
      FCP: { good: 1800, needsImprovement: 3000 },
      TTI: { good: 100, needsImprovement: 300 },
      CLS: { good: 0.1, needsImprovement: 0.25 },
      SI: { good: 3.4, needsImprovement: 1.8 },
      ...budgets
    }
    
    this.setupAlertThresholds()
    this.setupObservers()
  }

  private setupAlertThresholds() {
    // Set alert thresholds at 80% of budget limits
    this.alertThresholds.set('LCP', this.performanceBudgets.LCP.needsImprovement * 0.8)
    this.alertThresholds.set('FID', this.performanceBudgets.FID.needsImprovement * 0.8)
    this.alertThresholds.set('FCP', this.performanceBudgets.FCP.needsImprovement * 0.8)
    this.alertThresholds.set('TTI', this.performanceBudgets.TTI.needsImprovement * 0.8)
    this.alertThresholds.set('CLS', this.performanceBudgets.CLS.needsImprovement * 0.8)
    this.alertThresholds.set('SI', this.performanceBudgets.SI.needsImprovement * 0.8)
  }

  private setupObservers() {
    if (typeof PerformanceObserver === 'undefined') return

    // LCP Observer
    const lcpObserver = new PerformanceObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.name === 'largest-contentful-paint') {
          this.recordMetric('LCP', entry.startTime, entry.renderTime || entry.startTime + entry.duration)
        }
      })
    })
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true })
    this.observers.push(lcpObserver)

    // FID Observer
    const fidObserver = new PerformanceObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.name === 'first-input-delay') {
          this.recordMetric('FID', entry.startTime, entry.processingStart - entry.startTime)
        }
      })
    })
    fidObserver.observe({ type: 'first-input-delay', buffered: true })
    this.observers.push(fidObserver)

    // CLS Observer
    const clsObserver = new PerformanceObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.name === 'cumulative-layout-shift') {
          this.recordMetric('CLS', entry.startTime, entry.value)
        }
      })
    })
    clsObserver.observe({ type: 'cumulative-layout-shift', buffered: true })
    this.observers.push(clsObserver)

    // FCP Observer
    const fcpObserver = new PerformanceObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.name === 'first-contentful-paint') {
          this.recordMetric('FCP', entry.startTime, entry.renderTime || entry.startTime + entry.duration)
        }
      })
    })
    fcpObserver.observe({ type: 'first-contentful-paint', buffered: true })
    this.observers.push(fcpObserver)

    // TTI Observer (using Navigation Timing API)
    this.measureTTI()
  }

  private measureTTI() {
    if ('PerformanceObserver' in window && 'navigation' in PerformanceObserver.supportedEntryTypes) {
      const navObserver = new PerformanceObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.entryType === 'navigation') {
            const navEntry = entry as PerformanceNavigationTiming
            const tti = this.calculateTTI(navEntry)
            if (tti) {
              this.recordMetric('TTI', navEntry.startTime, tti)
            }
          }
        })
      })
      navObserver.observe({ type: 'navigation', buffered: true })
      this.observers.push(navObserver)
    }
  }

  private calculateTTI(navEntry: PerformanceNavigationTiming): number | null {
    // Simple TTI calculation - can be enhanced with more sophisticated algorithms
    const loadComplete = navEntry.loadEventEnd
    const domContentLoaded = navEntry.domContentLoadedEventEnd
    
    if (loadComplete && domContentLoaded) {
      return Math.max(loadComplete, domContentLoaded)
    }
    
    return null
  }

  private recordMetric(name: string, startTime: number, value: number) {
    const metric: WebVitalsMetric = {
      name,
      value,
      rating: this.getRating(name, value),
      history: this.metrics.get(name)?.history || [],
      timestamp: Date.now()
    }
    
    this.metrics.set(name, metric)
    this.checkAlertThresholds(name, value)
    this.logMetric(metric)
  }

  private getRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
    const budget = this.performanceBudgets[name as keyof PerformanceThresholds]
    if (!budget) return 'good'
    
    if (value <= budget.good) return 'good'
    if (value <= budget.needsImprovement) return 'needs-improvement'
    return 'poor'
  }

  private checkAlertThresholds(name: string, value: number) {
    const threshold = this.alertThresholds.get(name)
    if (!threshold) return
    
    if (value > threshold) {
      this.triggerPerformanceAlert(name, value, threshold)
    }
  }

  private triggerPerformanceAlert(name: string, value: number, threshold: number) {
    const alert = {
      type: 'performance',
      metric: name,
      value,
      threshold,
      severity: value > threshold * 1.5 ? 'critical' : 'warning',
      timestamp: Date.now()
    }
    
    console.warn(`[Performance Alert] ${name} exceeded threshold: ${value}ms (threshold: ${threshold}ms)`)
    
    // Dispatch custom event for handling
    window.dispatchEvent(new CustomEvent('performanceAlert', { detail: alert }))
  }

  private logMetric(metric: WebVitalsMetric) {
    const logLevel = metric.rating === 'poor' ? 'warn' : metric.rating === 'needs-improvement' ? 'info' : 'debug'
    console[logLevel](`[Web Vitals] ${metric.name}: ${metric.value}ms (${metric.rating})`)
  }

  startMonitoring() {
    if (this.isMonitoring) return
    
    this.isMonitoring = true
    console.log('[Enhanced Web Vitals] Monitoring started')
  }

  stopMonitoring() {
    if (!this.isMonitoring) return
    
    this.observers.forEach(observer => observer.disconnect())
    this.observers = []
    this.isMonitoring = false
    console.log('[Enhanced Web Vitals] Monitoring stopped')
  }

  getMetrics(): WebVitalsMetric[] {
    return Array.from(this.metrics.values())
  }

  getMetric(name: string): WebVitalsMetric | null {
    return this.metrics.get(name) || null
  }

  getPerformanceScore(): number {
    const metrics = this.getMetrics()
    if (metrics.length === 0) return 100
    
    let totalScore = 0
    let weightSum = 0
    
    metrics.forEach(metric => {
      let score = 0
      let weight = 1
      
      switch (metric.name) {
        case 'LCP':
          score = metric.rating === 'good' ? 100 : metric.rating === 'needs-improvement' ? 60 : 20
          weight = 2.5 // Most important
          break
        case 'FID':
          score = metric.rating === 'good' ? 100 : metric.rating === 'needs-improvement' ? 60 : 20
          weight = 2 // Very important
          break
        case 'CLS':
          score = metric.rating === 'good' ? 100 : metric.rating === 'needs-improvement' ? 60 : 20
          weight = 1.5 // Important
          break
        case 'FCP':
          score = metric.rating === 'good' ? 100 : metric.rating === 'needs-improvement' ? 60 : 20
          weight = 1 // Important
          break
        case 'TTI':
          score = metric.rating === 'good' ? 100 : metric.rating === 'needs-improvement' ? 60 : 20
          weight = 1.5 // Important
          break
        default:
          score = 50
          weight = 0.5
      }
      
      totalScore += score * weight
      weightSum += weight
    })
    
    return Math.round(totalScore / weightSum)
  }

  generateReport(): PerformanceReport {
    const metrics = this.getMetrics()
    const score = this.getPerformanceScore()
    const grade = this.calculateGrade(score)
    
    return {
      score,
      grade,
      metrics,
      recommendations: this.generateRecommendations(metrics),
      timestamp: Date.now()
    }
  }

  private calculateGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 90) return 'A'
    if (score >= 80) return 'B'
    if (score >= 70) return 'C'
    if (score >= 60) return 'D'
    return 'F'
  }

  private generateRecommendations(metrics: WebVitalsMetric[]): string[] {
    const recommendations: string[] = []
    
    metrics.forEach(metric => {
      switch (metric.name) {
        case 'LCP':
          if (metric.rating === 'poor') {
            recommendations.push('Optimize server response time and reduce render-blocking resources')
            recommendations.push('Implement resource hints (preconnect, preload, prefetch)')
            recommendations.push('Optimize images and use modern image formats')
          }
          break
        case 'FID':
          if (metric.rating === 'poor') {
            recommendations.push('Reduce JavaScript execution time')
            recommendations.push('Break up long-running tasks with setTimeout or Web Workers')
            recommendations.push('Optimize event listeners and remove unused third-party scripts')
          }
          break
        case 'CLS':
          if (metric.rating === 'poor') {
            recommendations.push('Include size attributes for images and videos')
            recommendations.push('Avoid inserting content above existing content')
            recommendations.push('Use transform animations instead of animating layout properties')
          }
          break
        case 'FCP':
          if (metric.rating === 'poor') {
            recommendations.push('Optimize server rendering and implement SSR')
            recommendations.push('Reduce critical resource size')
            recommendations.push('Implement resource prioritization')
          }
          break
        case 'TTI':
          if (metric.rating === 'poor') {
            recommendations.push('Optimize JavaScript bundle size and implement code splitting')
            recommendations.push('Defer non-critical JavaScript')
            recommendations.push('Implement service worker caching')
          }
          break
      }
    })
    
    return recommendations
  }

  destroy() {
    this.stopMonitoring()
    this.metrics.clear()
    this.alertThresholds.clear()
  }
}

/**
 * React Hook for enhanced Web Vitals monitoring
 */
export function useEnhancedWebVitals(options: {
  budgets?: PerformanceThresholds
  onMetricUpdate?: (metric: WebVitalsMetric) => void
  onPerformanceAlert?: (alert: any) => void
  autoStart?: boolean
} = {}) {
  const [monitor, setMonitor] = React.useState<EnhancedWebVitalsMonitor | null>(null)
  
  React.useEffect(() => {
    if (options.autoStart && !monitor) {
      const enhancedMonitor = EnhancedWebVitalsMonitor.getInstance(options.budgets)
      setMonitor(enhancedMonitor)
      
      enhancedMonitor.startMonitoring()
      
      // Set up event listeners
      if (options.onMetricUpdate) {
        const handleMetricUpdate = (event: CustomEvent) => {
          options.onMetricUpdate!(event.detail)
        }
        window.addEventListener('metricUpdate', handleMetricUpdate)
      }
      
      if (options.onPerformanceAlert) {
        const handlePerformanceAlert = (event: CustomEvent) => {
          options.onPerformanceAlert!(event.detail)
        }
        window.addEventListener('performanceAlert', handlePerformanceAlert)
      }
      
      return () => {
        window.removeEventListener('metricUpdate', handleMetricUpdate)
        window.removeEventListener('performanceAlert', handlePerformanceAlert)
        enhancedMonitor.destroy()
      }
    }
  }, [options.autoStart, options.onMetricUpdate, options.onPerformanceAlert])
  
  return {
    monitor,
    startMonitoring: () => monitor?.startMonitoring(),
    stopMonitoring: () => monitor?.stopMonitoring(),
    getMetrics: () => monitor?.getMetrics() || [],
    getPerformanceScore: () => monitor?.getPerformanceScore() || 0,
    generateReport: () => monitor?.generateReport() || { score: 0, grade: 'F', metrics: [], recommendations: [], timestamp: Date.now() }
  }
}