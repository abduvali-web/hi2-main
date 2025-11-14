/**
 * OpenAPI specification endpoint
 */

import { NextRequest, NextResponse } from 'next/server'
import { exportOpenAPIJSON } from '@/lib/openapi-generator'
import { securityMiddleware } from '@/lib/enhanced-security-headers'

export async function GET(request: NextRequest) {
  try {
    // Apply security headers
    const response = NextResponse.next()
    securityMiddleware()(request)
    
    // Generate OpenAPI specification
    const openApiSpec = exportOpenAPIJSON()
    
    // Return JSON specification
    return new NextResponse(openApiSpec, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })
  } catch (error) {
    console.error('Error generating OpenAPI spec:', error)
    return new NextResponse(
      JSON.stringify({
        success: false,
        error: {
          code: 'OPENAPI_GENERATION_ERROR',
          message: 'Failed to generate OpenAPI specification',
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}