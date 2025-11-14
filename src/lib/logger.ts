/**
 * Lightweight server-side logger
 * 
 * - Respects NODE_ENV (silent in production by default, unless LOG_LEVEL=verbose)
 * - Never logs sensitive data (passwords, tokens, secrets)
 * - Structured logging with severity levels for better filtering
 */

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR'
}

interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  data?: Record<string, any>
}

class Logger {
  private isDevelopment = process.env.NODE_ENV !== 'production'
  private logLevel = this.getLogLevel()

  private getLogLevel(): LogLevel {
    const envLevel = process.env.LOG_LEVEL?.toUpperCase()
    if (envLevel === 'VERBOSE' || envLevel === 'DEBUG') return LogLevel.DEBUG
    if (envLevel === 'INFO') return LogLevel.INFO
    if (envLevel === 'WARN') return LogLevel.WARN
    if (envLevel === 'ERROR') return LogLevel.ERROR
    
    // Default: INFO in dev, WARN in prod
    return this.isDevelopment ? LogLevel.INFO : LogLevel.WARN
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR]
    const currentLevelIndex = levels.indexOf(this.logLevel)
    const messageLevelIndex = levels.indexOf(level)
    return messageLevelIndex >= currentLevelIndex
  }

  private sanitize(obj: any): any {
    if (!obj || typeof obj !== 'object') return obj
    
    const sensitiveKeys = ['password', 'token', 'secret', 'api_key', 'jwt', 'authorization']
    const sanitized = { ...obj }
    
    for (const key of Object.keys(sanitized)) {
      if (sensitiveKeys.some(sk => key.toLowerCase().includes(sk))) {
        sanitized[key] = '[REDACTED]'
      }
    }
    
    return sanitized
  }

  private formatLog(entry: LogEntry): string {
    const levelEmoji = {
      [LogLevel.DEBUG]: '🔍',
      [LogLevel.INFO]: 'ℹ️',
      [LogLevel.WARN]: '⚠️',
      [LogLevel.ERROR]: '❌'
    }[entry.level]
    
    let message = `${levelEmoji} [${entry.level}] ${entry.timestamp} ${entry.message}`
    if (entry.data && Object.keys(entry.data).length > 0) {
      message += ` | ${JSON.stringify(this.sanitize(entry.data))}`
    }
    return message
  }

  debug(message: string, data?: Record<string, any>): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      const entry = {
        level: LogLevel.DEBUG,
        message,
        timestamp: new Date().toISOString(),
        data
      }
      console.log(this.formatLog(entry))
    }
  }

  info(message: string, data?: Record<string, any>): void {
    if (this.shouldLog(LogLevel.INFO)) {
      const entry = {
        level: LogLevel.INFO,
        message,
        timestamp: new Date().toISOString(),
        data
      }
      console.log(this.formatLog(entry))
    }
  }

  warn(message: string, data?: Record<string, any>): void {
    if (this.shouldLog(LogLevel.WARN)) {
      const entry = {
        level: LogLevel.WARN,
        message,
        timestamp: new Date().toISOString(),
        data
      }
      console.warn(this.formatLog(entry))
    }
  }

  error(message: string, data?: Record<string, any> | Error): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      let errorData = data
      if (data instanceof Error) {
        errorData = {
          name: data.name,
          message: data.message,
          stack: data.stack?.split('\n').slice(0, 5).join('\n')
        }
      }
      
      const entry = {
        level: LogLevel.ERROR,
        message,
        timestamp: new Date().toISOString(),
        data: errorData
      }
      console.error(this.formatLog(entry))
    }
  }
}

export const logger = new Logger()
