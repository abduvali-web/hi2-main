/**
 * Performance Monitoring Utility
 * Tracks API response times, database queries, and component render times
 */

export interface PerformanceMetric {
  name: string
  duration: number
  timestamp: number
  type: 'api' | 'database' | 'component' | 'custom'
  status?: 'success' | 'error'
  details?: Record<string, any>
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = []
  private timers: Map<string, number> = new Map()

  /**
   * Start timing an operation
   */
  start(label: string): string {
    const id = `${label}-${Date.now()}-${Math.random()}`
    this.timers.set(id, performance.now())
    return id
  }

  /**
   * End timing and record metric
   */
  end(
    id: string,
    name: string,
    type: 'api' | 'database' | 'component' | 'custom' = 'custom',
    status: 'success' | 'error' = 'success',
    details?: Record<string, any>
  ): PerformanceMetric | null {
    const startTime = this.timers.get(id)
    if (!startTime) {
      console.warn(`Timer ${id} not found`)
      return null
    }

    const duration = performance.now() - startTime
    const metric: PerformanceMetric = {
      name,
      duration,
      timestamp: Date.now(),
      type,
      status,
      details,
    }

    this.metrics.push(metric)
    this.timers.delete(id)

    // Log slow operations
    this.logIfSlow(metric)

    return metric
  }

  /**
   * Record API performance
   */
  recordAPI(endpoint: string, duration: number, status: number, details?: Record<string, any>) {
    const metric: PerformanceMetric = {
      name: `API: ${endpoint}`,
      duration,
      timestamp: Date.now(),
      type: 'api',
      status: status >= 200 && status < 300 ? 'success' : 'error',
      details: { ...details, statusCode: status },
    }

    this.metrics.push(metric)
    this.logIfSlow(metric)
  }

  /**
   * Record database query performance
   */
  recordDatabase(query: string, duration: number, rowCount?: number) {
    const metric: PerformanceMetric = {
      name: `Database: ${query.substring(0, 50)}`,
      duration,
      timestamp: Date.now(),
      type: 'database',
      status: 'success',
      details: { rowCount },
    }

    this.metrics.push(metric)
    this.logIfSlow(metric)
  }

  /**
   * Log if operation exceeds threshold
   */
  private logIfSlow(metric: PerformanceMetric) {
    const thresholds: Record<PerformanceMetric['type'], number> = {
      api: 1000, // 1 second
      database: 500, // 500ms
      component: 300, // 300ms
      custom: 1000, // 1 second
    }

    const threshold = thresholds[metric.type]

    if (metric.duration > threshold) {
      console.warn(
        `🐌 Slow ${metric.type}: ${metric.name} took ${metric.duration.toFixed(2)}ms (threshold: ${threshold}ms)`,
        metric.details
      )
    }
  }

  /**
   * Get all metrics
   */
  getMetrics(): PerformanceMetric[] {
    return [...this.metrics]
  }

  /**
   * Get metrics by type
   */
  getMetricsByType(type: PerformanceMetric['type']): PerformanceMetric[] {
    return this.metrics.filter((m) => m.type === type)
  }

  /**
   * Get average duration for a metric
   */
  getAverageDuration(name: string): number {
    const relevant = this.metrics.filter((m) => m.name === name)
    if (relevant.length === 0) return 0

    const total = relevant.reduce((sum, m) => sum + m.duration, 0)
    return total / relevant.length
  }

  /**
   * Get metrics summary
   */
  getSummary() {
    const byType = {
      api: this.getMetricsByType('api'),
      database: this.getMetricsByType('database'),
      component: this.getMetricsByType('component'),
      custom: this.getMetricsByType('custom'),
    }

    return {
      totalMetrics: this.metrics.length,
      byType: {
        api: {
          count: byType.api.length,
          avgDuration: byType.api.length > 0
            ? byType.api.reduce((sum, m) => sum + m.duration, 0) / byType.api.length
            : 0,
          slowest: byType.api.length > 0
            ? byType.api.reduce((prev, curr) =>
                prev.duration > curr.duration ? prev : curr
              )
            : null,
        },
        database: {
          count: byType.database.length,
          avgDuration: byType.database.length > 0
            ? byType.database.reduce((sum, m) => sum + m.duration, 0) / byType.database.length
            : 0,
          slowest: byType.database.length > 0
            ? byType.database.reduce((prev, curr) =>
                prev.duration > curr.duration ? prev : curr
              )
            : null,
        },
        component: {
          count: byType.component.length,
          avgDuration: byType.component.length > 0
            ? byType.component.reduce((sum, m) => sum + m.duration, 0) / byType.component.length
            : 0,
          slowest: byType.component.length > 0
            ? byType.component.reduce((prev, curr) =>
                prev.duration > curr.duration ? prev : curr
              )
            : null,
        },
      },
    }
  }

  /**
   * Clear all metrics
   */
  clear() {
    this.metrics = []
    this.timers.clear()
  }

  /**
   * Export metrics for analysis
   */
  export() {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        metrics: this.metrics,
        summary: this.getSummary(),
      },
      null,
      2
    )
  }
}

// Export singleton instance
export const performanceMonitor = new PerformanceMonitor()

/**
 * Hook for tracking React component render performance
 */
export function usePerformanceMonitor(componentName: string) {
  const timerId = performanceMonitor.start(componentName)

  return () => {
    performanceMonitor.end(timerId, `Component: ${componentName}`, 'component')
  }
}

/**
 * Middleware for tracking API request performance
 */
export function trackAPIPerformance(endpoint: string) {
  return function middleware(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value

    descriptor.value = async function (...args: any[]) {
      const timerId = performanceMonitor.start(endpoint)
      const startTime = Date.now()

      try {
        const result = await originalMethod.apply(this, args)
        const duration = Date.now() - startTime
        const status = result?.status || 200

        performanceMonitor.recordAPI(endpoint, duration, status)

        return result
      } catch (error) {
        const duration = Date.now() - startTime
        performanceMonitor.recordAPI(endpoint, duration, 500, { error: String(error) })
        throw error
      }
    }

    return descriptor
  }
}
