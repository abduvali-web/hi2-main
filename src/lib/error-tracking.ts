/**
 * Error Tracking and Logging Utility
 * Tracks errors, warnings, and important events
 */

export interface ErrorLog {
  id: string
  timestamp: number
  level: 'error' | 'warning' | 'info' | 'debug'
  message: string
  context?: Record<string, any>
  stack?: string
  url?: string
  userAgent?: string
  userId?: string
}

export interface ErrorStats {
  totalErrors: number
  totalWarnings: number
  totalInfo: number
  errorsByType: Record<string, number>
  recentErrors: ErrorLog[]
}

class ErrorTracker {
  private logs: ErrorLog[] = []
  private maxLogs = 1000 // Keep last 1000 logs in memory
  private listeners: ((log: ErrorLog) => void)[] = []

  /**
   * Log an error
   */
  error(message: string, context?: Record<string, any>, error?: Error) {
    this.log('error', message, context, error?.stack)
  }

  /**
   * Log a warning
   */
  warn(message: string, context?: Record<string, any>) {
    this.log('warning', message, context)
  }

  /**
   * Log info
   */
  info(message: string, context?: Record<string, any>) {
    this.log('info', message, context)
  }

  /**
   * Log debug
   */
  debug(message: string, context?: Record<string, any>) {
    if (process.env.NODE_ENV === 'development') {
      this.log('debug', message, context)
    }
  }

  /**
   * Internal logging method
   */
  private log(
    level: ErrorLog['level'],
    message: string,
    context?: Record<string, any>,
    stack?: string
  ) {
    const log: ErrorLog = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      level,
      message,
      context,
      stack,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      userId: this.getUserId(),
    }

    this.logs.push(log)

    // Keep logs under max limit
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs)
    }

    // Notify listeners
    this.listeners.forEach((listener) => listener(log))

    // Console output
    this.consoleOutput(log)

    // Send to external service if configured
    this.sendToExternalService(log)
  }

  /**
   * Console output
   */
  private consoleOutput(log: ErrorLog) {
    const prefix = `[${log.level.toUpperCase()}]`
    const timestamp = new Date(log.timestamp).toISOString()

    switch (log.level) {
      case 'error':
        console.error(`${prefix} ${timestamp}:`, log.message, log.context)
        break
      case 'warning':
        console.warn(`${prefix} ${timestamp}:`, log.message, log.context)
        break
      case 'info':
        console.info(`${prefix} ${timestamp}:`, log.message, log.context)
        break
      case 'debug':
        console.debug(`${prefix} ${timestamp}:`, log.message, log.context)
        break
    }
  }

  /**
   * Send to external error tracking service (Sentry, etc.)
   */
  private sendToExternalService(log: ErrorLog) {
    // TODO: Implement integration with Sentry or similar
    // Example:
    // if (window.Sentry && log.level === 'error') {
    //   window.Sentry.captureException(new Error(log.message), {
    //     contexts: log.context,
    //   })
    // }
  }

  /**
   * Get current user ID if available
   */
  private getUserId(): string | undefined {
    if (typeof window === 'undefined') return undefined

    try {
      const user = localStorage.getItem('user')
      if (user) {
        const userData = JSON.parse(user)
        return userData.id
      }
    } catch {
      // Ignore parsing errors
    }

    return undefined
  }

  /**
   * Get all logs
   */
  getLogs(level?: ErrorLog['level']): ErrorLog[] {
    if (!level) return [...this.logs]
    return this.logs.filter((log) => log.level === level)
  }

  /**
   * Get recent logs
   */
  getRecentLogs(count: number = 10): ErrorLog[] {
    return this.logs.slice(-count).reverse()
  }

  /**
   * Get error statistics
   */
  getStats(): ErrorStats {
    const errorsByType: Record<string, number> = {}

    this.logs.forEach((log) => {
      const key = `${log.level}:${log.message.split(':')[0]}`
      errorsByType[key] = (errorsByType[key] || 0) + 1
    })

    return {
      totalErrors: this.logs.filter((log) => log.level === 'error').length,
      totalWarnings: this.logs.filter((log) => log.level === 'warning').length,
      totalInfo: this.logs.filter((log) => log.level === 'info').length,
      errorsByType,
      recentErrors: this.getRecentLogs(10),
    }
  }

  /**
   * Subscribe to new logs
   */
  subscribe(callback: (log: ErrorLog) => void): () => void {
    this.listeners.push(callback)

    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter((listener) => listener !== callback)
    }
  }

  /**
   * Clear all logs
   */
  clear() {
    this.logs = []
  }

  /**
   * Export logs
   */
  export() {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        logs: this.logs,
        stats: this.getStats(),
      },
      null,
      2
    )
  }

  /**
   * Download logs as file
   */
  downloadLogs() {
    if (typeof window === 'undefined') return

    const data = this.export()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `error-logs-${new Date().getTime()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }
}

// Export singleton instance
export const errorTracker = new ErrorTracker()

/**
 * Set up global error handlers
 */
export function setupGlobalErrorHandlers() {
  if (typeof window === 'undefined') return

  // Handle uncaught errors
  window.addEventListener('error', (event) => {
    errorTracker.error('Uncaught error', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    })
  })

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    errorTracker.error('Unhandled promise rejection', {
      reason: String(event.reason),
    })
  })

  // Handle console errors (for third-party scripts)
  const originalError = console.error
  console.error = function (...args: any[]) {
    errorTracker.error('Console error', { args })
    originalError.apply(console, args)
  }
}
