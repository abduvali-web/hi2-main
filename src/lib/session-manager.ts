/**
 * Secure session management with token rotation
 */

import { SignJWT, jwtVerify, importPKCS8 } from 'jose'
import { db } from './db'
import { sanitizeIpAddress } from './input-sanitization'

interface SessionData {
  userId: string
  email: string
  role: string
  sessionId: string
  issuedAt: number
  expiresAt: number
  lastActivity: number
  ipAddress?: string
  userAgent?: string
}

interface RefreshTokenData {
  sessionId: string
  userId: string
  tokenHash: string
  expiresAt: number
  createdAt: number
  isUsed: boolean
}

// Session configuration
const SESSION_CONFIG = {
  // Access token lifetime (15 minutes)
  ACCESS_TOKEN_LIFETIME: 15 * 60 * 1000,
  
  // Refresh token lifetime (7 days)
  REFRESH_TOKEN_LIFETIME: 7 * 24 * 60 * 60 * 1000,
  
  // Maximum sessions per user
  MAX_SESSIONS_PER_USER: 5,
  
  // Inactivity timeout (30 minutes)
  INACTIVITY_TIMEOUT: 30 * 60 * 1000,
  
  // Token rotation threshold (rotate after 10 minutes)
  TOKEN_ROTATION_THRESHOLD: 10 * 60 * 1000,
}

// In-memory session store (in production, use Redis or similar)
const sessionStore = new Map<string, SessionData>()
const refreshTokenStore = new Map<string, RefreshTokenData>()

// JWT secret key (should be stored securely)
let jwtSecretKey: crypto.CryptoKey | null = null

/**
 * Initialize JWT keys
 */
async function initializeJWTKeys() {
  if (jwtSecretKey) return jwtSecretKey

  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }

  jwtSecretKey = await importPKCS8(secret, { algorithm: 'HS256' })
  return jwtSecretKey
}

/**
 * Generate a secure session ID
 */
function generateSessionId(): string {
  return crypto.randomUUID()
}

/**
 * Generate a secure token hash
 */
async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(token)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Create a new session
 */
export async function createSession(
  userId: string,
  email: string,
  role: string,
  ipAddress?: string,
  userAgent?: string
): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
  const sessionId = generateSessionId()
  const now = Date.now()
  const expiresAt = now + SESSION_CONFIG.ACCESS_TOKEN_LIFETIME

  const sessionData: SessionData = {
    userId,
    email,
    role,
    sessionId,
    issuedAt: now,
    expiresAt,
    lastActivity: now,
    ipAddress: sanitizeIpAddress(ipAddress) || undefined,
    userAgent: userAgent ? userAgent.slice(0, 500) : undefined,
  }

  // Store session
  sessionStore.set(sessionId, sessionData)

  // Clean up old sessions for this user
  await cleanupOldSessions(userId)

  // Create access token
  const accessToken = await createAccessToken(sessionData)

  // Create refresh token
  const refreshToken = await createRefreshToken(sessionId, userId)

  return {
    accessToken,
    refreshToken,
    sessionId,
  }
}

/**
 * Create access token
 */
async function createAccessToken(sessionData: SessionData): Promise<string> {
  const key = await initializeJWTKeys()
  
  const jwt = await new SignJWT({
    sessionId: sessionData.sessionId,
    userId: sessionData.userId,
    email: sessionData.email,
    role: sessionData.role,
    issuedAt: sessionData.issuedAt,
    expiresAt: sessionData.expiresAt,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(new Date(sessionData.issuedAt))
    .setExpirationTime(new Date(sessionData.expiresAt))
    .sign(key)

  return jwt
}

/**
 * Create refresh token
 */
async function createRefreshToken(sessionId: string, userId: string): Promise<string> {
  const key = await initializeJWTKeys()
  const now = Date.now()
  const expiresAt = now + SESSION_CONFIG.REFRESH_TOKEN_LIFETIME
  
  const refreshTokenId = generateSessionId()
  const refreshToken = crypto.randomUUID()
  
  // Store refresh token data
  const refreshTokenData: RefreshTokenData = {
    sessionId,
    userId,
    tokenHash: await hashToken(refreshToken),
    expiresAt,
    createdAt: now,
    isUsed: false,
  }
  
  refreshTokenStore.set(refreshTokenId, refreshTokenData)
  
  const jwt = await new SignJWT({
    refreshTokenId,
    sessionId,
    userId,
    type: 'refresh',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(new Date(now))
    .setExpirationTime(new Date(expiresAt))
    .sign(key)

  return jwt
}

/**
 * Validate access token
 */
export async function validateAccessToken(token: string): Promise<SessionData | null> {
  try {
    const key = await initializeJWTKeys()
    const { payload } = await jwtVerify(token, key)
    
    const sessionId = payload.sessionId as string
    const session = sessionStore.get(sessionId)
    
    if (!session) {
      return null
    }

    // Check if session has expired
    if (Date.now() > session.expiresAt) {
      sessionStore.delete(sessionId)
      return null
    }

    // Check inactivity timeout
    if (Date.now() - session.lastActivity > SESSION_CONFIG.INACTIVITY_TIMEOUT) {
      sessionStore.delete(sessionId)
      return null
    }

    // Update last activity
    session.lastActivity = Date.now()
    sessionStore.set(sessionId, session)

    return session
  } catch (error) {
    return null
  }
}

/**
 * Refresh access token
 */
export async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string } | null> {
  try {
    const key = await initializeJWTKeys()
    const { payload } = await jwtVerify(refreshToken, key)
    
    if (payload.type !== 'refresh') {
      return null
    }

    const refreshTokenId = payload.refreshTokenId as string
    const refreshTokenData = refreshTokenStore.get(refreshTokenId)
    
    if (!refreshTokenData || refreshTokenData.isUsed) {
      return null
    }

    // Check if refresh token has expired
    if (Date.now() > refreshTokenData.expiresAt) {
      refreshTokenStore.delete(refreshTokenId)
      return null
    }

    // Mark refresh token as used
    refreshTokenData.isUsed = true
    refreshTokenStore.set(refreshTokenId, refreshTokenData)

    // Get session data
    const session = sessionStore.get(refreshTokenData.sessionId)
    if (!session) {
      return null
    }

    // Check if token rotation is needed
    const now = Date.now()
    const shouldRotate = (now - session.issuedAt) > SESSION_CONFIG.TOKEN_ROTATION_THRESHOLD

    if (shouldRotate) {
      // Create new session
      const newSession = await createSession(
        session.userId,
        session.email,
        session.role,
        session.ipAddress,
        session.userAgent
      )
      
      // Invalidate old session
      await invalidateSession(session.sessionId)
      
      return {
        accessToken: newSession.accessToken,
        refreshToken: newSession.refreshToken,
      }
    } else {
      // Just create new access token
      const newAccessToken = await createAccessToken(session)
      const newRefreshToken = await createRefreshToken(session.sessionId, session.userId)
      
      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      }
    }
  } catch (error) {
    return null
  }
}

/**
 * Invalidate session
 */
export async function invalidateSession(sessionId: string): Promise<void> {
  sessionStore.delete(sessionId)
  
  // Invalidate all refresh tokens for this session
  for (const [tokenId, tokenData] of refreshTokenStore.entries()) {
    if (tokenData.sessionId === sessionId) {
      tokenData.isUsed = true
      refreshTokenStore.set(tokenId, tokenData)
    }
  }
}

/**
 * Invalidate all sessions for a user
 */
export async function invalidateAllUserSessions(userId: string): Promise<void> {
  // Find all sessions for this user
  const userSessions: string[] = []
  for (const [sessionId, session] of sessionStore.entries()) {
    if (session.userId === userId) {
      userSessions.push(sessionId)
    }
  }

  // Invalidate all user sessions
  for (const sessionId of userSessions) {
    await invalidateSession(sessionId)
  }
}

/**
 * Clean up old sessions
 */
async function cleanupOldSessions(userId: string): Promise<void> {
  const userSessions: Array<{ sessionId: string; issuedAt: number }> = []
  
  for (const [sessionId, session] of sessionStore.entries()) {
    if (session.userId === userId) {
      userSessions.push({ sessionId, issuedAt: session.issuedAt })
    }
  }

  // Sort by issuedAt (newest first)
  userSessions.sort((a, b) => b.issuedAt - a.issuedAt)

  // Keep only the most recent sessions
  if (userSessions.length > SESSION_CONFIG.MAX_SESSIONS_PER_USER) {
    const sessionsToRemove = userSessions.slice(SESSION_CONFIG.MAX_SESSIONS_PER_USER)
    for (const { sessionId } of sessionsToRemove) {
      await invalidateSession(sessionId)
    }
  }
}

/**
 * Get active sessions for a user
 */
export async function getUserSessions(userId: string): Promise<Array<{
  sessionId: string
  issuedAt: number
  lastActivity: number
  ipAddress?: string
  userAgent?: string
}>> {
  const sessions: Array<{
    sessionId: string
    issuedAt: number
    lastActivity: number
    ipAddress?: string
    userAgent?: string
  }> = []

  for (const [sessionId, session] of sessionStore.entries()) {
    if (session.userId === userId && Date.now() <= session.expiresAt) {
      sessions.push({
        sessionId,
        issuedAt: session.issuedAt,
        lastActivity: session.lastActivity,
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
      })
    }
  }

  return sessions.sort((a, b) => b.lastActivity - a.lastActivity)
}

/**
 * Check session security
 */
export async function checkSessionSecurity(
  sessionId: string,
  ipAddress?: string,
  userAgent?: string
): Promise<{ isValid: boolean; shouldRotate: boolean }> {
  const session = sessionStore.get(sessionId)
  
  if (!session) {
    return { isValid: false, shouldRotate: false }
  }

  const sanitizedIp = sanitizeIpAddress(ipAddress)
  const currentIp = sanitizedIp || 'unknown'
  const storedIp = session.ipAddress || 'unknown'
  
  // Check for IP address change
  const ipChanged = currentIp !== storedIp
  
  // Check for user agent change
  const userAgentChanged = userAgent !== session.userAgent
  
  // Check if token rotation is needed
  const shouldRotate = 
    ipChanged || 
    userAgentChanged || 
    (Date.now() - session.issuedAt) > SESSION_CONFIG.TOKEN_ROTATION_THRESHOLD

  return {
    isValid: true,
    shouldRotate,
  }
}

/**
 * Cleanup expired sessions and tokens
 */
export function cleanupExpiredSessions(): void {
  const now = Date.now()
  
  // Clean up expired sessions
  for (const [sessionId, session] of sessionStore.entries()) {
    if (now > session.expiresAt || (now - session.lastActivity) > SESSION_CONFIG.INACTIVITY_TIMEOUT) {
      sessionStore.delete(sessionId)
    }
  }

  // Clean up expired refresh tokens
  for (const [tokenId, tokenData] of refreshTokenStore.entries()) {
    if (now > tokenData.expiresAt) {
      refreshTokenStore.delete(tokenId)
    }
  }
}

/**
 * Get session statistics
 */
export function getSessionStats(): {
  totalSessions: number
  activeSessions: number
  expiredSessions: number
  totalRefreshTokens: number
  usedRefreshTokens: number
} {
  const now = Date.now()
  let activeSessions = 0
  let expiredSessions = 0
  let usedRefreshTokens = 0

  for (const session of sessionStore.values()) {
    if (now > session.expiresAt || (now - session.lastActivity) > SESSION_CONFIG.INACTIVITY_TIMEOUT) {
      expiredSessions++
    } else {
      activeSessions++
    }
  }

  for (const tokenData of refreshTokenStore.values()) {
    if (tokenData.isUsed) {
      usedRefreshTokens++
    }
  }

  return {
    totalSessions: sessionStore.size,
    activeSessions,
    expiredSessions,
    totalRefreshTokens: refreshTokenStore.size,
    usedRefreshTokens,
  }
}

// Run cleanup periodically
setInterval(cleanupExpiredSessions, 5 * 60 * 1000) // Every 5 minutes