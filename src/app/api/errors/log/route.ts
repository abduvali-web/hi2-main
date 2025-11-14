import { NextRequest, NextResponse } from 'next/server'
import { ApiResponseHandler } from '@/lib/api-response'
import { withCacheHeaders, CACHE_PRESETS } from '@/lib/cache-headers'

interface ErrorLogData {
  message: string
  stack?: string
  componentStack?: string
  timestamp: string
  userAgent: string
  url: string
  retryCount: number
}

/**
 * POST /api/errors/log - Log client-side errors
 * Used by ErrorBoundary component to log errors in production
 */
export async function POST(request: NextRequest) {
  try {
    const errorData: ErrorLogData = await request.json()
    
    // Validate required fields
    if (!errorData.message || !errorData.timestamp) {
      return ApiResponseHandler.badRequest('Missing required error fields')
    }

    // In production, you would send this to your error tracking service
    // For now, we'll just log it to console
    if (process.env.NODE_ENV === 'production') {
      console.group('🚨 Production Error Logged')
      console.error('Error Message:', errorData.message)
      console.error('URL:', errorData.url)
      console.error('User Agent:', errorData.userAgent)
      console.error('Timestamp:', errorData.timestamp)
      console.error('Retry Count:', errorData.retryCount)
      
      if (errorData.stack) {
        console.error('Stack Trace:', errorData.stack)
      }
      
      if (errorData.componentStack) {
        console.error('Component Stack:', errorData.componentStack)
      }
      
      console.groupEnd()

      // TODO: Send to external error tracking service
      // Examples:
      // - Sentry
      // - LogRocket
      // - Custom logging service
      // - Database logging
    }

    // Return success response
    const response = ApiResponseHandler.success({ logged: true })
    
    // Don't cache error logging responses
    return withCacheHeaders(response, CACHE_PRESETS.NO_CACHE)
    
  } catch (error) {
    console.error('Error logging failed:', error)
    return ApiResponseHandler.serverError('Failed to log error')
  }
}

/**
 * GET /api/errors/log - Health check for error logging
 */
export async function GET() {
  return ApiResponseHandler.success({ 
    status: 'Error logging endpoint is active',
    timestamp: new Date().toISOString()
  })
}