import { NextResponse } from 'next/server'

/**
 * Standard API Response Interface
 * All API endpoints should return this format for consistency
 * 
 * Example Success Response:
 * {
 *   success: true,
 *   data: { id: 1, name: 'John' },
 *   meta: { timestamp: '2025-11-13T21:00:00Z' }
 * }
 * 
 * Example Error Response:
 * {
 *   success: false,
 *   error: {
 *     code: 'VALIDATION_ERROR',
 *     message: 'Email is invalid',
 *     details: { email: 'Invalid email format' }
 *   },
 *   meta: { timestamp: '2025-11-13T21:00:00Z' }
 * }
 */
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: Record<string, any>
  }
  meta?: {
    timestamp: string
    path?: string
  }
}

/**
 * Centralized API Response Handler
 * Ensures all endpoints return consistent response format
 * 
 * Benefits:
 * - Consistent error handling across all APIs
 * - Easier frontend error handling
 * - Better debugging with error codes
 * - Standard response structure
 * 
 * Usage:
 * - return ApiResponseHandler.success(data)
 * - return ApiResponseHandler.error('CODE', 'Message', 400)
 * - return ApiResponseHandler.unauthorized()
 * - return ApiResponseHandler.validation('Field error', { field: 'error message' })
 */
export class ApiResponseHandler {
  /**
   * Success response (200 OK or custom status)
   * @param data - Response data
   * @param status - HTTP status code (default: 200)
   */
  static success<T>(data: T, status = 200) {
    return NextResponse.json<ApiResponse<T>>(
      {
        success: true,
        data,
        meta: {
          timestamp: new Date().toISOString(),
        },
      },
      { status }
    )
  }

  /**
   * Created response (201 Created)
   * Use when creating new resources
   */
  static created<T>(data: T) {
    return this.success(data, 201)
  }

  /**
   * Generic error response
   * @param code - Error code (e.g., 'VALIDATION_ERROR')
   * @param message - Error message
   * @param status - HTTP status code
   * @param details - Additional error details
   */
  static error(
    code: string,
    message: string,
    status = 400,
    details?: Record<string, any>
  ) {
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: {
          code,
          message,
          ...(details && { details }),
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      },
      { status }
    )
  }

  /**
   * Validation error (422 Unprocessable Entity)
   * Use for input validation failures
   */
  static validation(message: string, details?: Record<string, any>) {
    return this.error('VALIDATION_ERROR', message, 422, details)
  }

  /**
   * Unauthorized (401)
   * Use when authentication fails
   */
  static unauthorized(message = 'Unauthorized access') {
    return this.error('UNAUTHORIZED', message, 401)
  }

  /**
   * Forbidden (403)
   * Use when user lacks permissions
   */
  static forbidden(message = 'Access forbidden') {
    return this.error('FORBIDDEN', message, 403)
  }

  /**
   * Not Found (404)
   * Use when resource doesn't exist
   */
  static notFound(message = 'Resource not found') {
    return this.error('NOT_FOUND', message, 404)
  }

  /**
   * Conflict (409)
   * Use for resource conflicts (e.g., duplicate key)
   */
  static conflict(message = 'Resource conflict') {
    return this.error('CONFLICT', message, 409)
  }

  /**
   * Rate Limited (429)
   * Use when request limit exceeded
   */
  static rateLimited(message = 'Too many requests') {
    return this.error('RATE_LIMITED', message, 429)
  }

  /**
   * Bad Request (400)
   * Use for general bad requests
   */
  static badRequest(message = 'Bad request') {
    return this.error('BAD_REQUEST', message, 400)
  }

  /**
   * Server Error (500)
   * Use for unexpected server errors
   */
  static serverError(message = 'Internal server error') {
    return this.error('SERVER_ERROR', message, 500)
  }

  /**
   * Service Unavailable (503)
   * Use when service is temporarily down
   */
  static serviceUnavailable(message = 'Service temporarily unavailable') {
    return this.error('SERVICE_UNAVAILABLE', message, 503)
  }

  /**
   * Handle caught exceptions
   * Logs error and returns appropriate response
   */
  static handleException(
    error: unknown,
    context?: { action?: string; resource?: string }
  ) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const action = context?.action || 'operation'
    const resource = context?.resource || 'resource'

    console.error(`[API Error] ${resource}:${action}`, error)

    // Don't expose internal error details in production
    if (process.env.NODE_ENV === 'production') {
      return this.serverError('An error occurred while processing your request')
    }

    // In development, include more details
    return this.serverError(`[${resource}:${action}] ${errorMessage}`)
  }
}

/**
 * Type helper for API responses
 * Usage: const response: ApiResponseType<YourData> = await fetch(...).then(r => r.json())
 */
export type ApiResponseType<T> = ApiResponse<T>

/**
 * Helper function to check if response is an error
 */
export function isApiError(response: ApiResponse): boolean {
  return !response.success
}

/**
 * Helper function to get error details from API response
 */
export function getApiError(response: ApiResponse): string {
  if (!response.error) return 'Unknown error'
  return response.error.message
}
