/**
 * Base service class providing common functionality for all services
 * Implements consistent error handling, logging, and database operations
 */

import { db } from '@/lib/db'
import { logger } from '@/lib/logger'
import { handleError, AppError, ErrorCode } from '@/lib/error-handler'
import { logDataOperation, AuditEventType } from '@/lib/audit-logger'

export interface ServiceOptions {
  userId?: string
  userRole?: string
  requestId?: string
}

export interface PaginationOptions {
  page?: number
  limit?: number
  cursor?: string
  orderBy?: any
}

export interface ServiceResult<T = any> {
  success: boolean
  data?: T
  error?: string
  metadata?: {
    total?: number
    page?: number
    limit?: number
    hasMore?: boolean
    nextCursor?: string
  }
}

/**
 * Base service class with common functionality
 */
export abstract class BaseService {
  protected options: ServiceOptions

  constructor(options: ServiceOptions = {}) {
    this.options = options
  }

  /**
   * Handle service errors with consistent logging and formatting
   */
  protected handleError(error: unknown, context: string): ServiceResult {
    const appError = error instanceof AppError ? error : new AppError(
      ErrorCode.INTERNAL_ERROR,
      'An unexpected error occurred',
      500
    )

    logger.error(`Service error in ${context}`, {
      error: appError.message,
      stack: appError.stack,
      userId: this.options.userId,
      userRole: this.options.userRole,
      requestId: this.options.requestId
    })

    return {
      success: false,
      error: appError.message
    }
  }

  /**
   * Log service operations for audit trail
   */
  protected async logOperation(
    eventType: AuditEventType,
    entityType: string,
    entityId: string,
    description: string,
    oldValues?: any,
    newValues?: any
  ): Promise<void> {
    if (!this.options.userId) return

    await logDataOperation(
      {} as Request, // Mock request for service layer
      eventType,
      this.options.userId,
      this.options.userRole || 'UNKNOWN',
      entityType,
      entityId,
      description,
      oldValues,
      newValues
    )
  }

  /**
   * Create pagination metadata for consistent API responses
   */
  protected createPaginationMetadata(
    total: number,
    page: number,
    limit: number,
    hasMore: boolean,
    nextCursor?: string
  ): ServiceResult['metadata'] {
    return {
      total,
      page,
      limit,
      hasMore,
      nextCursor
    }
  }

  /**
   * Validate required service options
   */
  protected validateOptions(): void {
    if (!this.options.userId) {
      throw new AppError(
        ErrorCode.UNAUTHORIZED,
        'User ID is required for this operation',
        401
      )
    }
  }

  /**
   * Execute database operation with error handling
   */
  protected async executeDbOperation<T>(
    operation: () => Promise<T>,
    context: string
  ): Promise<ServiceResult<T>> {
    try {
      const result = await operation()
      return {
        success: true,
        data: result
      }
    } catch (error) {
      return this.handleError(error, context)
    }
  }

  /**
   * Check database health before operations
   */
  protected async checkDatabaseHealth(): Promise<void> {
    // This would integrate with the existing health check functionality
    try {
      await db.$queryRaw`SELECT 1`
    } catch (error) {
      throw new AppError(
        ErrorCode.DATABASE_ERROR,
        'Database connection failed',
        503
      )
    }
  }
}