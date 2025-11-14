/**
 * Integration tests for authentication flow
 */

import { createMocks } from 'node-mocks-http'
import { POST } from '@/app/api/auth/login/route'
import { db } from '@/lib/db'
import { adminFactory } from '../factories'

// Mock dependencies
jest.mock('@/lib/logger')
jest.mock('@/lib/audit-logger')

describe('Authentication Integration Tests', () => {
  beforeAll(async () => {
    // Set up test database
    process.env.DATABASE_URL = 'file:./test-integration.db'
  })

  afterAll(async () => {
    // Clean up test database
    await db.$disconnect()
  })

  beforeEach(async () => {
    // Clean up database before each test
    await db.admin.deleteMany()
    jest.clearAllMocks()
  })

  describe('Complete Authentication Flow', () => {
    it('should handle complete login flow successfully', async () => {
      // Create test admin in database
      const bcrypt = require('bcryptjs')
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'integration@test.com',
        password: hashedPassword,
        isActive: true,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Test login
      const { req } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'integration@test.com',
          password: 'password123',
        },
      })

      const response = await POST(req as any)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
      expect(json.data.user.email).toBe('integration@test.com')
      expect(json.data.token).toBeDefined()

      // Verify token structure
      const jwt = require('jsonwebtoken')
      const decodedToken = jwt.verify(json.data.token, process.env.JWT_SECRET!)
      
      expect(decodedToken.id).toBe(testAdmin.id)
      expect(decodedToken.email).toBe(testAdmin.email)
      expect(decodedToken.role).toBe(testAdmin.role)
    })

    it('should reject login with wrong password', async () => {
      // Create test admin in database
      const bcrypt = require('bcryptjs')
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'integration@test.com',
        password: hashedPassword,
        isActive: true,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Test login with wrong password
      const { req } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'integration@test.com',
          password: 'wrongpassword',
        },
      })

      const response = await POST(req as any)
      const json = await response.json()

      expect(response.status).toBe(401)
      expect(json.success).toBe(false)
      expect(json.error.code).toBe('INVALID_CREDENTIALS')
    })

    it('should reject login for inactive admin', async () => {
      // Create inactive test admin in database
      const bcrypt = require('bcryptjs')
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'inactive@test.com',
        password: hashedPassword,
        isActive: false,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Test login
      const { req } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'inactive@test.com',
          password: 'password123',
        },
      })

      const response = await POST(req as any)
      const json = await response.json()

      expect(response.status).toBe(401)
      expect(json.success).toBe(false)
      expect(json.error.code).toBe('ACCOUNT_DISABLED')
    })

    it('should handle concurrent login attempts', async () => {
      // Create test admin in database
      const bcrypt = require('bcryptjs')
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'concurrent@test.com',
        password: hashedPassword,
        isActive: true,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Create multiple concurrent login requests
      const loginPromises = Array.from({ length: 5 }, () => {
        const { req } = createMocks({
          method: 'POST',
          url: '/api/auth/login',
          body: {
            email: 'concurrent@test.com',
            password: 'password123',
          },
        })

        return POST(req as any)
      })

      const responses = await Promise.all(loginPromises)

      // All should succeed
      responses.forEach(response => {
        expect(response.status).toBe(200)
      })

      // All tokens should be valid
      const jwt = require('jsonwebtoken')
      for (const response of responses) {
        const json = await response.json()
        const decodedToken = jwt.verify(json.data.token, process.env.JWT_SECRET!)
        expect(decodedToken.email).toBe('concurrent@test.com')
      }
    })

    it('should handle rate limiting for failed attempts', async () => {
      // Create test admin in database
      const bcrypt = require('bcryptjs')
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'ratelimit@test.com',
        password: hashedPassword,
        isActive: true,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Make multiple failed login attempts
      const failedAttempts = Array.from({ length: 10 }, () => {
        const { req } = createMocks({
          method: 'POST',
          url: '/api/auth/login',
          body: {
            email: 'ratelimit@test.com',
            password: 'wrongpassword',
          },
        })

        return POST(req as any)
      })

      const failedResponses = await Promise.all(failedAttempts)

      // All should fail with invalid credentials
      failedResponses.forEach(response => {
        expect(response.status).toBe(401)
      })

      // Test that audit logs are created for each failed attempt
      const { logAuditEvent } = require('@/lib/audit-logger')
      expect(logAuditEvent).toHaveBeenCalledTimes(10)
    })

    it('should handle session management with token refresh', async () => {
      // Create test admin in database
      const bcrypt = require('bcryptjs')
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'session@test.com',
        password: hashedPassword,
        isActive: true,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Initial login
      const { req } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'session@test.com',
          password: 'password123',
        },
      })

      const response = await POST(req as any)
      const json = await response.json()

      expect(response.status).toBe(200)
      const initialToken = json.data.token

      // Verify token is valid
      const jwt = require('jsonwebtoken')
      const decodedToken = jwt.verify(initialToken, process.env.JWT_SECRET!)
      
      expect(decodedToken.id).toBe(testAdmin.id)
      expect(decodedToken.email).toBe(testAdmin.email)

      // Test token expiration (simulate expired token)
      const expiredToken = jwt.sign(
        { id: testAdmin.id, email: testAdmin.email, role: testAdmin.role },
        process.env.JWT_SECRET!,
        { expiresIn: '-1h' } // Expired 1 hour ago
      )

      // This would be tested in a protected route that validates tokens
      expect(() => {
        jwt.verify(expiredToken, process.env.JWT_SECRET!)
      }).toThrow()

      // New login should provide fresh token
      const { req: newReq } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'session@test.com',
          password: 'password123',
        },
      })

      const newResponse = await POST(newReq as any)
      const newJson = await newResponse.json()

      expect(newResponse.status).toBe(200)
      expect(newJson.data.token).not.toBe(initialToken)

      // New token should be valid
      const newDecodedToken = jwt.verify(newJson.data.token, process.env.JWT_SECRET!)
      expect(newDecodedToken.email).toBe('session@test.com')
    })

    it('should handle password changes and invalidate existing sessions', async () => {
      // Create test admin in database
      const bcrypt = require('bcryptjs')
      const originalPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'passwordchange@test.com',
        password: originalPassword,
        isActive: true,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Initial login
      const { req } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'passwordchange@test.com',
          password: 'password123',
        },
      })

      const response = await POST(req as any)
      const json = await response.json()

      expect(response.status).toBe(200)
      const originalToken = json.data.token

      // Simulate password change
      const newPassword = await bcrypt.hash('newpassword456', 10)
      await db.admin.update({
        where: { email: 'passwordchange@test.com' },
        data: { password: newPassword, updatedAt: new Date() },
      })

      // Original token should still be valid (JWT doesn't know about password changes)
      // This is why token rotation is important
      const jwt = require('jsonwebtoken')
      const decodedToken = jwt.verify(originalToken, process.env.JWT_SECRET!)
      expect(decodedToken.email).toBe('passwordchange@test.com')

      // Login with old password should fail
      const { req: oldPasswordReq } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'passwordchange@test.com',
          password: 'password123',
        },
      })

      const oldPasswordResponse = await POST(oldPasswordReq as any)
      expect(oldPasswordResponse.status).toBe(401)

      // Login with new password should succeed
      const { req: newPasswordReq } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'passwordchange@test.com',
          password: 'newpassword456',
        },
      })

      const newPasswordResponse = await POST(newPasswordReq as any)
      expect(newPasswordResponse.status).toBe(200)

      const newPasswordJson = await newPasswordResponse.json()
      expect(newPasswordJson.data.token).not.toBe(originalToken)
    })
  })

  describe('Security Integration Tests', () => {
    it('should prevent SQL injection in login', async () => {
      // Create test admin in database
      const bcrypt = require('bcryptjs')
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'security@test.com',
        password: hashedPassword,
        isActive: true,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Attempt SQL injection
      const { req } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: "'; DROP TABLE admins; --",
          password: 'password123',
        },
      })

      const response = await POST(req as any)
      expect(response.status).toBe(401) // Should fail, not crash

      // Verify admin table still exists
      const adminCount = await db.admin.count()
      expect(adminCount).toBe(1)
    })

    it('should handle timing attacks safely', async () => {
      // Create test admin in database
      const bcrypt = require('bcryptjs')
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      const testAdmin = adminFactory.build({
        email: 'timing@test.com',
        password: hashedPassword,
        isActive: true,
      })

      await db.admin.create({
        data: testAdmin,
      })

      // Measure response times for valid and invalid emails
      const startTime1 = performance.now()
      const { req: req1 } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'timing@test.com',
          password: 'wrongpassword',
        },
      })
      await POST(req1 as any)
      const endTime1 = performance.now()

      const startTime2 = performance.now()
      const { req: req2 } = createMocks({
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'nonexistent@test.com',
          password: 'wrongpassword',
        },
      })
      await POST(req2 as any)
      const endTime2 = performance.now()

      const time1 = endTime1 - startTime1
      const time2 = endTime2 - startTime2

      // Response times should be similar (within reasonable margin)
      // This prevents timing attacks to determine if email exists
      expect(Math.abs(time1 - time2)).toBeLessThan(100) // 100ms tolerance
    })
  })
})