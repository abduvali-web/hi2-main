/**
 * Comprehensive input sanitization utilities
 */

import DOMPurify from 'isomorphic-dompurify'
import { z } from 'zod'

// Sanitization configuration
const SANITIZATION_CONFIG = {
  ALLOWED_TAGS: [
    'p', 'br', 'strong', 'em', 'u', 'ol', 'ul', 'li',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'blockquote', 'code', 'pre',
    'a', 'img', 'div', 'span'
  ],
  ALLOWED_ATTRIBUTES: {
    'a': ['href', 'title', 'target'],
    'img': ['src', 'alt', 'width', 'height'],
    '*': ['class', 'id']
  },
  ALLOWED_URI_REGEX: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|cid|xmpp|data):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
}

/**
 * Sanitize HTML content to prevent XSS
 */
export function sanitizeHtml(html: string, options: {
  allowedTags?: string[]
  allowedAttributes?: Record<string, string[]>
  allowedUriRegex?: RegExp
} = {}): string {
  const config = {
    ALLOWED_TAGS: options.allowedTags || SANITIZATION_CONFIG.ALLOWED_TAGS,
    ALLOWED_ATTR: options.allowedAttributes || SANITIZATION_CONFIG.ALLOWED_ATTRIBUTES,
    ALLOWED_URI_REGEXP: options.allowedUriRegex || SANITIZATION_CONFIG.ALLOWED_URI_REGEX,
  }

  return DOMPurify.sanitize(html, config)
}

/**
 * Sanitize plain text input
 */
export function sanitizeText(text: string): string {
  if (typeof text !== 'string') {
    return ''
  }

  return text
    .trim()
    // Remove potentially dangerous characters
    .replace(/[\x00-\x1F\x7F]/g, '')
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    // Limit length to prevent DoS
    .slice(0, 10000)
}

/**
 * Sanitize email addresses
 */
export function sanitizeEmail(email: string): string {
  if (typeof email !== 'string') {
    return ''
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const sanitized = email.toLowerCase().trim()
  
  return emailRegex.test(sanitized) ? sanitized : ''
}

/**
 * Sanitize phone numbers
 */
export function sanitizePhone(phone: string): string {
  if (typeof phone !== 'string') {
    return ''
  }

  // Remove all non-digit characters except +, -, (, )
  const sanitized = phone.replace(/[^\d+\-\(\)\s]/g, '').trim()
  
  // Validate phone number format (basic validation)
  const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/
  return phoneRegex.test(sanitized) ? sanitized : ''
}

/**
 * Sanitize numeric input
 */
export function sanitizeNumber(value: any, options: {
  min?: number
  max?: number
  integer?: boolean
  positive?: boolean
} = {}): number | null {
  const { min, max, integer = false, positive = false } = options

  const num = Number(value)
  
  if (isNaN(num)) {
    return null
  }

  let result = num

  if (integer) {
    result = Math.floor(result)
  }

  if (positive && result < 0) {
    return null
  }

  if (min !== undefined && result < min) {
    return null
  }

  if (max !== undefined && result > max) {
    return null
  }

  return result
}

/**
 * Sanitize URL
 */
export function sanitizeUrl(url: string): string {
  if (typeof url !== 'string') {
    return ''
  }

  try {
    const urlObj = new URL(url)
    
    // Only allow http, https protocols
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return ''
    }

    // Remove dangerous parts
    urlObj.hash = ''
    urlObj.username = ''
    urlObj.password = ''

    return urlObj.toString()
  } catch {
    return ''
  }
}

/**
 * Sanitize file names
 */
export function sanitizeFileName(fileName: string): string {
  if (typeof fileName !== 'string') {
    return ''
  }

  return fileName
    .replace(/[<>:"/\\|?*]/g, '') // Remove invalid characters
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .replace(/_{2,}/g, '_') // Remove multiple underscores
    .toLowerCase()
    .slice(0, 255) // Limit length
}

/**
 * Sanitize JSON input
 */
export function sanitizeJson(json: string): any {
  if (typeof json !== 'string') {
    return null
  }

  try {
    const parsed = JSON.parse(json)
    
    // Recursively sanitize string values
    return sanitizeObject(parsed)
  } catch {
    return null
  }
}

/**
 * Recursively sanitize object properties
 */
function sanitizeObject(obj: any): any {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject)
  }

  const sanitized: any = {}
  for (const [key, value] of Object.entries(obj)) {
    // Sanitize key names
    const sanitizedKey = sanitizeText(key).replace(/[^a-zA-Z0-9_]/g, '_')
    
    if (typeof value === 'string') {
      sanitized[sanitizedKey] = sanitizeText(value)
    } else if (typeof value === 'object' && value !== null) {
      sanitized[sanitizedKey] = sanitizeObject(value)
    } else {
      sanitized[sanitizedKey] = value
    }
  }

  return sanitized
}

/**
 * Sanitize SQL-like input (basic protection)
 */
export function sanitizeSqlInput(input: string): string {
  if (typeof input !== 'string') {
    return ''
  }

  return input
    .replace(/['"\\;]/g, '') // Remove SQL injection characters
    .replace(/\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b/gi, '')
    .trim()
}

/**
 * Sanitize search query
 */
export function sanitizeSearchQuery(query: string): string {
  if (typeof query !== 'string') {
    return ''
  }

  return query
    .trim()
    .slice(0, 100) // Limit search query length
    .replace(/[<>]/g, '') // Remove HTML tags
    .replace(/['"]/g, '') // Remove quotes
}

/**
 * Sanitize address
 */
export function sanitizeAddress(address: string): string {
  if (typeof address !== 'string') {
    return ''
  }

  return address
    .trim()
    .slice(0, 500) // Limit address length
    .replace(/[<>]/g, '') // Remove HTML tags
    .replace(/['"]/g, '') // Remove quotes
}

/**
 * Sanitize date input
 */
export function sanitizeDate(date: string): string | null {
  if (typeof date !== 'string') {
    return null
  }

  const dateObj = new Date(date)
  
  if (isNaN(dateObj.getTime())) {
    return null
  }

  // Ensure date is within reasonable range
  const now = new Date()
  const minDate = new Date(now.getFullYear() - 10, 0, 1)
  const maxDate = new Date(now.getFullYear() + 2, 11, 31)

  if (dateObj < minDate || dateObj > maxDate) {
    return null
  }

  return dateObj.toISOString().split('T')[0]
}

/**
 * Sanitize time input
 */
export function sanitizeTime(time: string): string | null {
  if (typeof time !== 'string') {
    return null
  }

  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/
  if (!timeRegex.test(time)) {
    return null
  }

  return time
}

/**
 * Sanitize enum values
 */
export function sanitizeEnum<T extends string>(value: any, allowedValues: T[]): T | null {
  if (typeof value !== 'string') {
    return null
  }

  const sanitized = value.trim().toUpperCase()
  return allowedValues.includes(sanitized as T) ? (sanitized as T) : null
}

/**
 * Sanitize boolean input
 */
export function sanitizeBoolean(value: any): boolean {
  if (typeof value === 'boolean') {
    return value
  }

  if (typeof value === 'string') {
    const lower = value.toLowerCase()
    return ['true', '1', 'yes', 'on'].includes(lower)
  }

  if (typeof value === 'number') {
    return value !== 0
  }

  return false
}

/**
 * Create sanitization schema with Zod
 */
export function createSanitizationSchema<T extends z.ZodTypeAny>(schema: T): T {
  return schema.transform((data) => {
    if (typeof data === 'string') {
      return sanitizeText(data)
    }
    return data
  })
}

/**
 * Sanitize request body
 */
export function sanitizeRequestBody(body: any, schema?: z.ZodTypeAny): any {
  if (!body || typeof body !== 'object') {
    return {}
  }

  let sanitized = sanitizeObject(body)

  if (schema) {
    try {
      const result = schema.parse(sanitized)
      return result
    } catch (error) {
      throw new Error('Invalid request body format')
    }
  }

  return sanitized
}

/**
 * Sanitize query parameters
 */
export function sanitizeQueryParams(params: Record<string, any>): Record<string, string> {
  const sanitized: Record<string, string> = {}

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeText(value)
    } else if (typeof value === 'number') {
      sanitized[key] = value.toString()
    } else if (typeof value === 'boolean') {
      sanitized[key] = value ? 'true' : 'false'
    }
  }

  return sanitized
}

/**
 * Validate and sanitize file upload
 */
export function sanitizeFileUpload(file: File): { isValid: boolean; error?: string } {
  // Check file size (max 10MB)
  const maxSize = 10 * 1024 * 1024
  if (file.size > maxSize) {
    return { isValid: false, error: 'File size exceeds maximum allowed size' }
  }

  // Check file type
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]

  if (!allowedTypes.includes(file.type)) {
    return { isValid: false, error: 'File type not allowed' }
  }

  // Sanitize file name
  const sanitizedName = sanitizeFileName(file.name)
  if (!sanitizedName) {
    return { isValid: false, error: 'Invalid file name' }
  }

  return { isValid: true }
}

/**
 * Rate limiting sanitization
 */
export function sanitizeRateLimitKey(key: string): string {
  if (typeof key !== 'string') {
    return 'unknown'
  }

  return key
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .toLowerCase()
    .slice(0, 100)
}

/**
 * IP address sanitization
 */
export function sanitizeIpAddress(ip: string): string | null {
  if (typeof ip !== 'string') {
    return null
  }

  // Basic IPv4 validation
  const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
  
  // Basic IPv6 validation
  const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/
  
  const sanitized = ip.trim()
  
  if (ipv4Regex.test(sanitized) || ipv6Regex.test(sanitized)) {
    return sanitized
  }

  return null
}