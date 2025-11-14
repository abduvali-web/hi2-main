/**
 * Enhanced security headers middleware for production
 */

import { NextRequest, NextResponse } from 'next/server'

interface SecurityHeaderConfig {
  // Content Security Policy
  contentSecurityPolicy?: {
    defaultSrc?: string[]
    scriptSrc?: string[]
    styleSrc?: string[]
    imgSrc?: string[]
    connectSrc?: string[]
    fontSrc?: string[]
    objectSrc?: string[]
    mediaSrc?: string[]
    frameSrc?: string[]
    childSrc?: string[]
    workerSrc?: string[]
    manifestSrc?: string[]
    upgradeInsecureRequests?: boolean
  }
  
  // HSTS
  hsts?: {
    maxAge?: number
    includeSubDomains?: boolean
    preload?: boolean
  }
  
  // Feature Policy
  featurePolicy?: Record<string, string[]>
  
  // Permissions Policy
  permissionsPolicy?: Record<string, string[]>
  
  // Custom headers
  customHeaders?: Record<string, string>
}

// Default security configuration
const DEFAULT_SECURITY_CONFIG: SecurityHeaderConfig = {
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'"], // Consider removing unsafe-inline in production
    styleSrc: ["'self'", "'unsafe-inline'"], // Consider removing unsafe-inline in production
    imgSrc: ["'self'", "data:", "https:"],
    connectSrc: ["'self'"],
    fontSrc: ["'self'", "https:"],
    objectSrc: ["'none'"],
    mediaSrc: ["'self'"],
    frameSrc: ["'none'"],
    childSrc: ["'none'"],
    workerSrc: ["'self'"],
    manifestSrc: ["'self'"],
    upgradeInsecureRequests: true,
  },
  
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
  
  featurePolicy: {
    'geolocation': ["'self'"],
    'microphone': ["'none'"],
    'camera': ["'none'"],
    'payment': ["'none'"],
    'usb': ["'none'"],
    'magnetometer': ["'none'"],
    'gyroscope': ["'none'"],
    'accelerometer': ["'none'"],
    'ambient-light-sensor': ["'none'"],
    'autoplay': ["'self'"],
    'encrypted-media': ["'self'"],
    'fullscreen': ["'self'"],
    'picture-in-picture': ["'self'"],
  },
  
  permissionsPolicy: {
    'geolocation': [],
    'microphone': [],
    'camera': [],
    'payment': [],
    'usb': [],
    'magnetometer': [],
    'gyroscope': [],
    'accelerometer': [],
    'ambient-light-sensor': [],
    'autoplay': ['self'],
    'encrypted-media': ['self'],
    'fullscreen': ['self'],
    'picture-in-picture': ['self'],
  },
}

/**
 * Build Content Security Policy header value
 */
function buildContentSecurityPolicy(config: SecurityHeaderConfig['contentSecurityPolicy']): string {
  if (!config) return ''
  
  const directives: string[] = []
  
  if (config.defaultSrc) {
    directives.push(`default-src ${config.defaultSrc.join(' ')}`)
  }
  
  if (config.scriptSrc) {
    directives.push(`script-src ${config.scriptSrc.join(' ')}`)
  }
  
  if (config.styleSrc) {
    directives.push(`style-src ${config.styleSrc.join(' ')}`)
  }
  
  if (config.imgSrc) {
    directives.push(`img-src ${config.imgSrc.join(' ')}`)
  }
  
  if (config.connectSrc) {
    directives.push(`connect-src ${config.connectSrc.join(' ')}`)
  }
  
  if (config.fontSrc) {
    directives.push(`font-src ${config.fontSrc.join(' ')}`)
  }
  
  if (config.objectSrc) {
    directives.push(`object-src ${config.objectSrc.join(' ')}`)
  }
  
  if (config.mediaSrc) {
    directives.push(`media-src ${config.mediaSrc.join(' ')}`)
  }
  
  if (config.frameSrc) {
    directives.push(`frame-src ${config.frameSrc.join(' ')}`)
  }
  
  if (config.childSrc) {
    directives.push(`child-src ${config.childSrc.join(' ')}`)
  }
  
  if (config.workerSrc) {
    directives.push(`worker-src ${config.workerSrc.join(' ')}`)
  }
  
  if (config.manifestSrc) {
    directives.push(`manifest-src ${config.manifestSrc.join(' ')}`)
  }
  
  if (config.upgradeInsecureRequests) {
    directives.push('upgrade-insecure-requests')
  }
  
  return directives.join('; ')
}

/**
 * Build Feature Policy header value
 */
function buildFeaturePolicy(config: SecurityHeaderConfig['featurePolicy']): string {
  if (!config) return ''
  
  const directives: string[] = []
  
  for (const [feature, values] of Object.entries(config)) {
    directives.push(`${feature} ${values.join(' ')}`)
  }
  
  return directives.join('; ')
}

/**
 * Build Permissions Policy header value
 */
function buildPermissionsPolicy(config: SecurityHeaderConfig['permissionsPolicy']): string {
  if (!config) return ''
  
  const directives: string[] = []
  
  for (const [permission, values] of Object.entries(config)) {
    directives.push(`${permission}=${values.join(',')}`)
  }
  
  return directives.join(', ')
}

/**
 * Build HSTS header value
 */
function buildHSTSHeader(config: SecurityHeaderConfig['hsts']): string {
  if (!config) return ''
  
  const directives: string[] = [`max-age=${config.maxAge || 31536000}`]
  
  if (config.includeSubDomains) {
    directives.push('includeSubDomains')
  }
  
  if (config.preload) {
    directives.push('preload')
  }
  
  return directives.join('; ')
}

/**
 * Get environment-specific security configuration
 */
function getSecurityConfig(): SecurityHeaderConfig {
  const isDevelopment = process.env.NODE_ENV === 'development'
  const isProduction = process.env.NODE_ENV === 'production'
  const isTest = process.env.NODE_ENV === 'test'
  
  const config = { ...DEFAULT_SECURITY_CONFIG }
  
  // Adjust for development
  if (isDevelopment) {
    // More permissive CSP for development
    config.contentSecurityPolicy = {
      ...config.contentSecurityPolicy,
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      connectSrc: ["'self'", "ws:", "wss:"],
    }
  }
  
  // Stricter for production
  if (isProduction) {
    config.contentSecurityPolicy = {
      ...config.contentSecurityPolicy,
      scriptSrc: ["'self'"], // Remove unsafe-inline in production
      styleSrc: ["'self'"], // Remove unsafe-inline in production
      upgradeInsecureRequests: true,
    }
    
    // Add report-to for CSP violations
    config.customHeaders = {
      ...config.customHeaders,
      'Content-Security-Policy-Report-Only': buildContentSecurityPolicy({
        ...config.contentSecurityPolicy,
        'report-uri': '/api/security/csp-report',
      }),
    }
  }
  
  // Relaxed for testing
  if (isTest) {
    config.contentSecurityPolicy = {
      defaultSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
    }
  }
  
  return config
}

/**
 * Apply security headers to response
 */
export function applySecurityHeaders(
  response: NextResponse,
  config?: Partial<SecurityHeaderConfig>
): NextResponse {
  const securityConfig = { ...getSecurityConfig(), ...config }
  
  // Basic security headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  
  // Content Security Policy
  if (securityConfig.contentSecurityPolicy) {
    const csp = buildContentSecurityPolicy(securityConfig.contentSecurityPolicy)
    response.headers.set('Content-Security-Policy', csp)
  }
  
  // HTTP Strict Transport Security
  if (securityConfig.hsts && process.env.NODE_ENV === 'production') {
    const hsts = buildHSTSHeader(securityConfig.hsts)
    response.headers.set('Strict-Transport-Security', hsts)
  }
  
  // Feature Policy
  if (securityConfig.featurePolicy) {
    const featurePolicy = buildFeaturePolicy(securityConfig.featurePolicy)
    response.headers.set('Feature-Policy', featurePolicy)
  }
  
  // Permissions Policy
  if (securityConfig.permissionsPolicy) {
    const permissionsPolicy = buildPermissionsPolicy(securityConfig.permissionsPolicy)
    response.headers.set('Permissions-Policy', permissionsPolicy)
  }
  
  // Cache control for sensitive endpoints
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  response.headers.set('Pragma', 'no-cache')
  response.headers.set('Expires', '0')
  
  // Custom headers
  if (securityConfig.customHeaders) {
    for (const [name, value] of Object.entries(securityConfig.customHeaders)) {
      response.headers.set(name, value)
    }
  }
  
  return response
}

/**
 * Security middleware for Next.js API routes
 */
export function securityMiddleware(config?: Partial<SecurityHeaderConfig>) {
  return (request: NextRequest) => {
    const response = NextResponse.next()
    
    // Apply security headers
    applySecurityHeaders(response, config)
    
    // Add security context to request
    request.headers.set('x-security-applied', 'true')
    
    return response
  }
}

/**
 * CORS security configuration
 */
export function getCORSConfig(): {
  origin: string | string[]
  methods: string[]
  allowedHeaders: string[]
  exposedHeaders: string[]
  credentials: boolean
  maxAge: number
} {
  const isDevelopment = process.env.NODE_ENV === 'development'
  const isProduction = process.env.NODE_ENV === 'production'
  
  const allowedOrigins = isDevelopment 
    ? ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000']
    : (process.env.ALLOWED_ORIGINS?.split(',') || [])
  
  return {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-Client-Version',
      'X-Session-ID',
    ],
    exposedHeaders: [
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
      'X-Total-Count',
    ],
    credentials: true,
    maxAge: isProduction ? 86400 : 3600, // 24 hours in production, 1 hour in development
  }
}

/**
 * Apply CORS headers with security considerations
 */
export function applyCORSHeaders(
  response: NextResponse,
  origin?: string
): NextResponse {
  const corsConfig = getCORSConfig()
  
  // Validate origin
  const allowedOrigin = corsConfig.origin.includes('*') 
    ? '*'
    : corsConfig.origin.includes(origin || '')
      ? origin
      : corsConfig.origin[0]
  
  if (allowedOrigin) {
    response.headers.set('Access-Control-Allow-Origin', allowedOrigin)
  }
  
  response.headers.set('Access-Control-Allow-Methods', corsConfig.methods.join(', '))
  response.headers.set('Access-Control-Allow-Headers', corsConfig.allowedHeaders.join(', '))
  response.headers.set('Access-Control-Expose-Headers', corsConfig.exposedHeaders.join(', '))
  response.headers.set('Access-Control-Allow-Credentials', corsConfig.credentials.toString())
  response.headers.set('Access-Control-Max-Age', corsConfig.maxAge.toString())
  
  // Additional CORS security headers
  response.headers.set('Vary', 'Origin')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  
  return response
}

/**
 * CSRF protection headers
 */
export function applyCSRFProtection(response: NextResponse, token?: string): NextResponse {
  if (token) {
    response.headers.set('X-CSRF-Token', token)
    response.headers.set('X-CSRF-Token-Refresh', 'true')
  }
  
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  
  return response
}

/**
 * Security headers for API responses
 */
export function createSecureResponse(
  data: any,
  status: number = 200,
  securityConfig?: Partial<SecurityHeaderConfig>
): NextResponse {
  const response = NextResponse.json(data, { status })
  return applySecurityHeaders(response, securityConfig)
}

/**
 * Security headers for file downloads
 */
export function createSecureFileResponse(
  data: Buffer | ReadableStream,
  filename: string,
  contentType: string,
  securityConfig?: Partial<SecurityHeaderConfig>
): NextResponse {
  const response = new NextResponse(data, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'X-Content-Type-Options': 'nosniff',
      'X-Download-Options': 'noopen',
    },
  })
  
  return applySecurityHeaders(response, securityConfig)
}

/**
 * Security headers for static assets
 */
export function createSecureAssetResponse(
  data: Buffer | string,
  contentType: string,
  maxAge: number = 31536000, // 1 year
  securityConfig?: Partial<SecurityHeaderConfig>
): NextResponse {
  const response = new NextResponse(data, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': `public, max-age=${maxAge}, immutable`,
      'X-Content-Type-Options': 'nosniff',
    },
  })
  
  return applySecurityHeaders(response, securityConfig)
}

/**
 * Validate security configuration
 */
export function validateSecurityConfig(config: SecurityHeaderConfig): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []
  
  // Validate CSP
  if (config.contentSecurityPolicy) {
    const csp = config.contentSecurityPolicy
    if (csp.scriptSrc && csp.scriptSrc.includes("'unsafe-inline'") && process.env.NODE_ENV === 'production') {
      errors.push('Unsafe inline scripts not allowed in production')
    }
    
    if (csp.styleSrc && csp.styleSrc.includes("'unsafe-inline'") && process.env.NODE_ENV === 'production') {
      errors.push('Unsafe inline styles not allowed in production')
    }
  }
  
  // Validate HSTS
  if (config.hsts) {
    if (config.hsts.maxAge && config.hsts.maxAge < 31536000) {
      errors.push('HSTS max-age should be at least 31536000 (1 year)')
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  }
}