/**
 * Security monitoring and alerting system
 */

import { NextRequest } from 'next/server'
import { sanitizeIpAddress, sanitizeText } from './input-sanitization'
import { logAuditEvent } from './audit-logger'
import { db } from './db'

interface SecurityEvent {
  id: string
  type: SecurityEventType
  severity: 'low' | 'medium' | 'high' | 'critical'
  timestamp: number
  ipAddress?: string
  userAgent?: string
  userId?: string
  endpoint?: string
  details: Record<string, any>
  resolved: boolean
  resolvedAt?: number
}

interface SecurityAlert {
  id: string
  eventId: string
  type: AlertType
  message: string
  timestamp: number
  sent: boolean
  sentAt?: number
  channels: AlertChannel[]
}

enum SecurityEventType {
  SUSPICIOUS_LOGIN = 'SUSPICIOUS_LOGIN',
  MULTIPLE_FAILED_LOGINS = 'MULTIPLE_FAILED_LOGINS',
  BRUTE_FORCE_ATTEMPT = 'BRUTE_FORCE_ATTEMPT',
  UNAUTHORIZED_ACCESS = 'UNAUTHORIZED_ACCESS',
  PRIVILEGE_ESCALATION = 'PRIVILEGE_ESCALATION',
  SQL_INJECTION_ATTEMPT = 'SQL_INJECTION_ATTEMPT',
  XSS_ATTEMPT = 'XSS_ATTEMPT',
  CSRF_ATTEMPT = 'CSRF_ATTEMPT',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  ABNORMAL_API_USAGE = 'ABNORMAL_API_USAGE',
  SUSPICIOUS_FILE_UPLOAD = 'SUSPICIOUS_FILE_UPLOAD',
  DATA_EXFILTRATION_ATTEMPT = 'DATA_EXFILTRATION_ATTEMPT',
  SESSION_HIJACKING = 'SESSION_HIJACKING',
  UNUSUAL_USER_AGENT = 'UNUSUAL_USER_AGENT',
  GEOLOCATION_ANOMALY = 'GEOLOCATION_ANOMALY',
  TIME_BASED_ANOMALY = 'TIME_BASED_ANOMALY',
}

enum AlertType {
  IMMEDIATE = 'IMMEDIATE',
  HOURLY_DIGEST = 'HOURLY_DIGEST',
  DAILY_DIGEST = 'DAILY_DIGEST',
  WEEKLY_DIGEST = 'WEEKLY_DIGEST',
}

enum AlertChannel {
  EMAIL = 'EMAIL',
  SLACK = 'SLACK',
  WEBHOOK = 'WEBHOOK',
  SMS = 'SMS',
}

// Security monitoring configuration
const SECURITY_CONFIG = {
  // Failed login threshold for alerting
  FAILED_LOGIN_THRESHOLD: 5,
  
  // Time window for failed login tracking (minutes)
  FAILED_LOGIN_WINDOW: 15,
  
  // Brute force detection threshold
  BRUTE_FORCE_THRESHOLD: 10,
  
  // Rate limit exceeded threshold
  RATE_LIMIT_ALERT_THRESHOLD: 3,
  
  // Unusual API usage multiplier
  UNUSUAL_USAGE_MULTIPLIER: 3,
  
  // Alert cooldown period (minutes)
  ALERT_COOLDOWN: 30,
  
  // Enable/disable specific monitoring features
  ENABLE_GEOLOCATION_CHECKING: process.env.ENABLE_GEOLOCATION_CHECKING === 'true',
  ENABLE_BEHAVIOR_ANALYSIS: process.env.ENABLE_BEHAVIOR_ANALYSIS === 'true',
  ENABLE_REAL_TIME_ALERTS: process.env.ENABLE_REAL_TIME_ALERTS === 'true',
}

// In-memory storage (in production, use database)
const securityEvents = new Map<string, SecurityEvent>()
const securityAlerts = new Map<string, SecurityAlert>()
const failedLoginAttempts = new Map<string, number[]>()

// User behavior baselines
const userBaselines = new Map<string, {
  avgRequestsPerHour: number
  typicalEndpoints: string[]
  typicalTimeRanges: number[]
  lastSeen: number
}>()

/**
 * Create a security event
 */
export function createSecurityEvent(
  type: SecurityEventType,
  severity: 'low' | 'medium' | 'high' | 'critical',
  details: Record<string, any>,
  context: {
    ipAddress?: string
    userAgent?: string
    userId?: string
    endpoint?: string
  } = {}
): SecurityEvent {
  const eventId = crypto.randomUUID()
  const now = Date.now()
  
  const event: SecurityEvent = {
    id: eventId,
    type,
    severity,
    timestamp: now,
    ipAddress: sanitizeIpAddress(context.ipAddress),
    userAgent: context.userAgent ? sanitizeText(context.userAgent).slice(0, 500) : undefined,
    userId: context.userId,
    endpoint: context.endpoint,
    details,
    resolved: false,
  }
  
  securityEvents.set(eventId, event)
  
  // Log to audit trail
  logAuditEvent({
    adminId: context.userId || 'system',
    action: `SECURITY_EVENT_${type}`,
    entityType: 'security_event',
    entityId: eventId,
    newValues: JSON.stringify(details),
    description: `Security event: ${type} - ${severity}`,
  })
  
  // Trigger immediate alerts for critical events
  if (severity === 'critical' || severity === 'high') {
    triggerImmediateAlert(event)
  }
  
  return event
}

/**
 * Track failed login attempts
 */
export function trackFailedLogin(ipAddress: string, email: string): void {
  const now = Date.now()
  const windowStart = now - (SECURITY_CONFIG.FAILED_LOGIN_WINDOW * 60 * 1000)
  
  // Get existing attempts for this IP
  let attempts = failedLoginAttempts.get(ipAddress) || []
  
  // Filter attempts within the window
  attempts = attempts.filter(timestamp => timestamp > windowStart)
  attempts.push(now)
  
  failedLoginAttempts.set(ipAddress, attempts)
  
  // Check if threshold exceeded
  if (attempts.length >= SECURITY_CONFIG.FAILED_LOGIN_THRESHOLD) {
    createSecurityEvent(
      SecurityEventType.MULTIPLE_FAILED_LOGINS,
      'high',
      {
        ipAddress,
        email,
        attemptCount: attempts.length,
        timeWindow: SECURITY_CONFIG.FAILED_LOGIN_WINDOW,
      },
      { ipAddress }
    )
  }
  
  // Check for brute force patterns
  if (attempts.length >= SECURITY_CONFIG.BRUTE_FORCE_THRESHOLD) {
    createSecurityEvent(
      SecurityEventType.BRUTE_FORCE_ATTEMPT,
      'critical',
      {
        ipAddress,
        email,
        attemptCount: attempts.length,
        timeWindow: SECURITY_CONFIG.FAILED_LOGIN_WINDOW,
      },
      { ipAddress }
    )
  }
}

/**
 * Detect suspicious login patterns
 */
export function detectSuspiciousLogin(
  ipAddress: string,
  email: string,
  userAgent: string,
  success: boolean
): void {
  if (!success) {
    trackFailedLogin(ipAddress, email)
    return
  }
  
  // Check for unusual login patterns
  const attempts = failedLoginAttempts.get(ipAddress) || []
  const recentFailures = attempts.filter(
    timestamp => Date.now() - timestamp < (60 * 60 * 1000) // Last hour
  )
  
  if (recentFailures.length > 0) {
    createSecurityEvent(
      SecurityEventType.SUSPICIOUS_LOGIN,
      'medium',
      {
        ipAddress,
        email,
        userAgent,
        recentFailures: recentFailures.length,
        finallySucceeded: true,
      },
      { ipAddress, userAgent }
    )
  }
  
  // Clear failed attempts on successful login
  failedLoginAttempts.delete(ipAddress)
}

/**
 * Monitor API usage patterns
 */
export function monitorAPIUsage(
  userId: string,
  endpoint: string,
  timestamp: number = Date.now()
): void {
  // Get user baseline
  let baseline = userBaselines.get(userId)
  
  if (!baseline) {
    // Initialize baseline for new user
    baseline = {
      avgRequestsPerHour: 10, // Default baseline
      typicalEndpoints: [],
      typicalTimeRanges: [],
      lastSeen: timestamp,
    }
    userBaselines.set(userId, baseline)
  }
  
  // Update baseline with new data
  baseline.typicalEndpoints.push(endpoint)
  baseline.typicalTimeRanges.push(timestamp % (24 * 60 * 60 * 1000)) // Time of day
  
  // Keep only recent data
  if (baseline.typicalEndpoints.length > 100) {
    baseline.typicalEndpoints = baseline.typicalEndpoints.slice(-100)
  }
  
  if (baseline.typicalTimeRanges.length > 100) {
    baseline.typicalTimeRanges = baseline.typicalTimeRanges.slice(-100)
  }
  
  baseline.lastSeen = timestamp
  
  // Detect unusual usage (simplified)
  const recentEndpoints = baseline.typicalEndpoints.slice(-10)
  const uniqueEndpoints = new Set(recentEndpoints)
  
  if (uniqueEndpoints.size > SECURITY_CONFIG.UNUSUAL_USAGE_MULTIPLIER) {
    createSecurityEvent(
      SecurityEventType.ABNORMAL_API_USAGE,
      'medium',
      {
        userId,
        endpoint,
        uniqueEndpointCount: uniqueEndpoints.size,
        recentEndpoints: recentEndpoints,
      },
      { userId, endpoint }
    )
  }
}

/**
 * Detect SQL injection attempts
 */
export function detectSQLInjection(input: string, context: {
  ipAddress?: string
  endpoint?: string
  userId?: string
}): void {
  const sqlPatterns = [
    /('|(or|and)\s+['"]?\s*['"]?\s*\w+/i,
    /('|(union|select|insert|update|delete|drop|create|alter|exec|execute)\s+/i,
    /('|(waitfor|delay)\s+\(/i,
    /('|(char|varchar|nvarchar)\s*\(/i,
    /('|(convert|cast)\s*\(/i,
    /('|(substring|len|ascii)\s*\(/i,
    /('|(--|\/\*|\*\/|;)/i,
  ]
  
  for (const pattern of sqlPatterns) {
    if (pattern.test(input)) {
      createSecurityEvent(
        SecurityEventType.SQL_INJECTION_ATTEMPT,
        'high',
        {
          input: sanitizeText(input),
          pattern: pattern.source,
        },
        context
      )
      break
    }
  }
}

/**
 * Detect XSS attempts
 */
export function detectXSS(input: string, context: {
  ipAddress?: string
  endpoint?: string
  userId?: string
}): void {
  const xssPatterns = [
    /<script[^>]*>.*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe[^>]*>/gi,
    /<object[^>]*>/gi,
    /<embed[^>]*>/gi,
    /<link[^>]*>/gi,
    /<meta[^>]*>/gi,
    /expression\s*\(/gi,
    /@import/gi,
    /vbscript:/gi,
  ]
  
  for (const pattern of xssPatterns) {
    if (pattern.test(input)) {
      createSecurityEvent(
        SecurityEventType.XSS_ATTEMPT,
        'high',
        {
          input: sanitizeText(input),
          pattern: pattern.source,
        },
        context
      )
      break
    }
  }
}

/**
 * Detect CSRF attempts
 */
export function detectCSRF(
  origin: string,
  referer: string,
  method: string,
  context: {
    ipAddress?: string
    endpoint?: string
    userId?: string
  }
): void {
  // Check for state-changing operations without proper referer
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    if (!referer || !origin) {
      createSecurityEvent(
        SecurityEventType.CSRF_ATTEMPT,
        'medium',
        {
          method,
          origin,
          referer,
        },
        context
      )
    }
    
    // Check if origin and referer match
    if (origin && referer && !referer.includes(origin)) {
      createSecurityEvent(
        SecurityEventType.CSRF_ATTEMPT,
        'medium',
        {
          method,
          origin,
          referer,
          mismatch: true,
        },
        context
      )
    }
  }
}

/**
 * Monitor rate limit violations
 */
export function monitorRateLimitViolation(
  identifier: string,
  limit: number,
  windowMs: number,
  context: {
    ipAddress?: string
    endpoint?: string
    userId?: string
  }
): void {
  const violations = Array.from(securityEvents.values())
    .filter(event => 
      event.type === SecurityEventType.RATE_LIMIT_EXCEEDED &&
      event.ipAddress === context.ipAddress
    )
    .length
  
  if (violations >= SECURITY_CONFIG.RATE_LIMIT_ALERT_THRESHOLD) {
    createSecurityEvent(
      SecurityEventType.RATE_LIMIT_EXCEEDED,
      'medium',
      {
        identifier,
        limit,
        windowMs,
        violationCount: violations + 1,
      },
      context
    )
  }
}

/**
 * Detect unusual user agents
 */
export function detectUnusualUserAgent(
  userAgent: string,
  userId?: string,
  context: {
    ipAddress?: string
    endpoint?: string
  } = {}
): void {
  // Common bot/user agent patterns
  const suspiciousPatterns = [
    /bot|crawler|spider|scraper/i,
    /curl|wget|python|java|go-http/i,
    /sqlmap|nmap|metasploit/i,
    /burp|owasp|nikto/i,
  ]
  
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(userAgent)) {
      createSecurityEvent(
        SecurityEventType.UNUSUAL_USER_AGENT,
        'low',
        {
          userAgent: sanitizeText(userAgent),
          pattern: pattern.source,
        },
        { ...context, userAgent }
      )
      break
    }
  }
}

/**
 * Trigger immediate security alert
 */
async function triggerImmediateAlert(event: SecurityEvent): Promise<void> {
  if (!SECURITY_CONFIG.ENABLE_REAL_TIME_ALERTS) return
  
  const alertId = crypto.randomUUID()
  const alert: SecurityAlert = {
    id: alertId,
    eventId: event.id,
    type: AlertType.IMMEDIATE,
    message: generateAlertMessage(event),
    timestamp: Date.now(),
    sent: false,
    channels: getAlertChannels(event.severity),
  }
  
  securityAlerts.set(alertId, alert)
  
  // Send alerts through configured channels
  await sendAlert(alert)
}

/**
 * Generate alert message
 */
function generateAlertMessage(event: SecurityEvent): string {
  const severityEmoji = {
    low: '🟡',
    medium: '🟠',
    high: '🔴',
    critical: '🚨',
  }
  
  const emoji = severityEmoji[event.severity]
  const location = event.ipAddress ? ` from ${event.ipAddress}` : ''
  const user = event.userId ? ` by user ${event.userId}` : ''
  
  return `${emoji} Security Alert: ${event.type}${location}${user}\n\nDetails: ${JSON.stringify(event.details, null, 2)}`
}

/**
 * Get alert channels based on severity
 */
function getAlertChannels(severity: string): AlertChannel[] {
  const channels = [AlertChannel.EMAIL]
  
  if (severity === 'high' || severity === 'critical') {
    channels.push(AlertChannel.SLACK)
  }
  
  if (severity === 'critical') {
    channels.push(AlertChannel.SMS)
  }
  
  return channels
}

/**
 * Send alert through configured channels
 */
async function sendAlert(alert: SecurityAlert): Promise<void> {
  for (const channel of alert.channels) {
    try {
      switch (channel) {
        case AlertChannel.EMAIL:
          await sendEmailAlert(alert)
          break
        case AlertChannel.SLACK:
          await sendSlackAlert(alert)
          break
        case AlertChannel.WEBHOOK:
          await sendWebhookAlert(alert)
          break
        case AlertChannel.SMS:
          await sendSMSAlert(alert)
          break
      }
    } catch (error) {
      console.error(`Failed to send ${channel} alert:`, error)
    }
  }
  
  alert.sent = true
  alert.sentAt = Date.now()
  securityAlerts.set(alert.id, alert)
}

/**
 * Send email alert
 */
async function sendEmailAlert(alert: SecurityAlert): Promise<void> {
  // Implementation would depend on your email service
  console.log(`[EMAIL ALERT] ${alert.message}`)
}

/**
 * Send Slack alert
 */
async function sendSlackAlert(alert: SecurityAlert): Promise<void> {
  // Implementation would depend on Slack integration
  console.log(`[SLACK ALERT] ${alert.message}`)
}

/**
 * Send webhook alert
 */
async function sendWebhookAlert(alert: SecurityAlert): Promise<void> {
  const webhookUrl = process.env.SECURITY_WEBHOOK_URL
  if (!webhookUrl) return
  
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        alert,
        timestamp: new Date().toISOString(),
      }),
    })
  } catch (error) {
    console.error('Failed to send webhook alert:', error)
  }
}

/**
 * Send SMS alert
 */
async function sendSMSAlert(alert: SecurityAlert): Promise<void> {
  // Implementation would depend on SMS service
  console.log(`[SMS ALERT] ${alert.message}`)
}

/**
 * Get security dashboard data
 */
export function getSecurityDashboard(): {
  totalEvents: number
  criticalEvents: number
  highEvents: number
  mediumEvents: number
  lowEvents: number
  recentEvents: SecurityEvent[]
  topThreats: Array<{ type: string; count: number }>
  alertsByHour: Array<{ hour: number; count: number }>
} {
  const now = Date.now()
  const last24Hours = now - (24 * 60 * 60 * 1000)
  
  const recentEvents = Array.from(securityEvents.values())
    .filter(event => event.timestamp > last24Hours)
    .sort((a, b) => b.timestamp - a.timestamp)
  
  const eventsByType = new Map<SecurityEventType, number>()
  const alertsByHour = new Map<number, number>()
  
  for (const event of recentEvents) {
    // Count by type
    eventsByType.set(event.type, (eventsByType.get(event.type) || 0) + 1)
    
    // Count by hour
    const hour = new Date(event.timestamp).getHours()
    alertsByHour.set(hour, (alertsByHour.get(hour) || 0) + 1)
  }
  
  const topThreats = Array.from(eventsByType.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
  
  const alertsByHourArray = Array.from({ length: 24 }, (_, i) => ({
    hour: i,
    count: alertsByHour.get(i) || 0,
  }))
  
  return {
    totalEvents: recentEvents.length,
    criticalEvents: recentEvents.filter(e => e.severity === 'critical').length,
    highEvents: recentEvents.filter(e => e.severity === 'high').length,
    mediumEvents: recentEvents.filter(e => e.severity === 'medium').length,
    lowEvents: recentEvents.filter(e => e.severity === 'low').length,
    recentEvents: recentEvents.slice(0, 50),
    topThreats,
    alertsByHour: alertsByHourArray,
  }
}

/**
 * Cleanup old security events
 */
export function cleanupSecurityEvents(): void {
  const now = Date.now()
  const retentionPeriod = 30 * 24 * 60 * 60 * 1000 // 30 days
  
  for (const [eventId, event] of securityEvents.entries()) {
    if (now - event.timestamp > retentionPeriod) {
      securityEvents.delete(eventId)
    }
  }
  
  // Cleanup old alerts
  const alertRetentionPeriod = 7 * 24 * 60 * 60 * 1000 // 7 days
  for (const [alertId, alert] of securityAlerts.entries()) {
    if (now - alert.timestamp > alertRetentionPeriod) {
      securityAlerts.delete(alertId)
    }
  }
}

// Run cleanup periodically
setInterval(cleanupSecurityEvents, 60 * 60 * 1000) // Every hour