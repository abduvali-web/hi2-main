/**
 * Unit tests for authentication login API
 */

import { POST } from '../route'
import { createMockRequest, expectApiResponse, expectApiError, setupDatabaseMocks, resetDatabaseMocks } from '@/__tests__/helpers/api-test-helpers'
import { adminFactory } from '@/__tests__/factories'

// Mock dependencies
jest.mock('@/lib/auth-middleware')
jest.mock('@/lib/jwt')
jest.mock('@/lib/logger')
jest.mock('@/lib/audit-logger')

describe('/api/auth/login', () => {
  let mockDb: any

  beforeEach(() => {
    mockDb = setupDatabaseMocks()
    jest.clearAllMocks()
  })

  afterEach(() => {
    resetDatabaseMocks()
  })

  describe('POST /api/auth/login', () => {
    it('should successfully authenticate with valid credentials', async () => {
      const testAdmin = adminFactory.build({
        email: 'test@example.com',
        password: '$2a$10$hashedpassword',
        isActive: true,
      })

      mockDb.admin.findUnique.mockResolvedValue(testAdmin)

      // Mock password comparison
      const bcrypt = require('bcryptjs')
      bcrypt.compare = jest.fn().mockResolvedValue(true)

      // Mock JWT token generation
      const { generateToken } = require('@/lib/jwt')
      generateToken.mockReturnValue('mock-jwt-token')

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
          password: 'password123',
        },
      })

      const response = await POST(req)
      const json = await expectApiResponse(response, 200)

      expect(json.data).toEqual({
        user: {
          id: testAdmin.id,
          email: testAdmin.email,
          name: testAdmin.name,
          role: testAdmin.role,
        },
        token: 'mock-jwt-token',
      })

      expect(mockDb.admin.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      })

      expect(bcrypt.compare).toHaveBeenCalledWith('password123', testAdmin.password)
      expect(generateToken).toHaveBeenCalledWith({
        id: testAdmin.id,
        email: testAdmin.email,
        role: testAdmin.role,
      })
    })

    it('should reject login with invalid email', async () => {
      mockDb.admin.findUnique.mockResolvedValue(null)

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'nonexistent@example.com',
          password: 'password123',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 401, 'INVALID_CREDENTIALS')

      expect(mockDb.admin.findUnique).toHaveBeenCalledWith({
        where: { email: 'nonexistent@example.com' },
      })
    })

    it('should reject login with invalid password', async () => {
      const testAdmin = adminFactory.build({
        email: 'test@example.com',
        password: '$2a$10$hashedpassword',
        isActive: true,
      })

      mockDb.admin.findUnique.mockResolvedValue(testAdmin)

      // Mock password comparison failure
      const bcrypt = require('bcryptjs')
      bcrypt.compare = jest.fn().mockResolvedValue(false)

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
          password: 'wrongpassword',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 401, 'INVALID_CREDENTIALS')

      expect(bcrypt.compare).toHaveBeenCalledWith('wrongpassword', testAdmin.password)
    })

    it('should reject login for inactive admin', async () => {
      const testAdmin = adminFactory.build({
        email: 'test@example.com',
        password: '$2a$10$hashedpassword',
        isActive: false,
      })

      mockDb.admin.findUnique.mockResolvedValue(testAdmin)

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
          password: 'password123',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 401, 'ACCOUNT_DISABLED')
    })

    it('should handle missing email field', async () => {
      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          password: 'password123',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 422, 'VALIDATION_ERROR')
    })

    it('should handle missing password field', async () => {
      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 422, 'VALIDATION_ERROR')
    })

    it('should handle invalid email format', async () => {
      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'invalid-email',
          password: 'password123',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 422, 'VALIDATION_ERROR')
    })

    it('should handle database errors', async () => {
      mockDb.admin.findUnique.mockRejectedValue(new Error('Database connection failed'))

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
          password: 'password123',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 500, 'INTERNAL_ERROR')
    })

    it('should handle password comparison errors', async () => {
      const testAdmin = adminFactory.build({
        email: 'test@example.com',
        password: '$2a$10$hashedpassword',
        isActive: true,
      })

      mockDb.admin.findUnique.mockResolvedValue(testAdmin)

      // Mock password comparison error
      const bcrypt = require('bcryptjs')
      bcrypt.compare = jest.fn().mockRejectedValue(new Error('Password comparison failed'))

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
          password: 'password123',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 500, 'INTERNAL_ERROR')
    })

    it('should handle JWT generation errors', async () => {
      const testAdmin = adminFactory.build({
        email: 'test@example.com',
        password: '$2a$10$hashedpassword',
        isActive: true,
      })

      mockDb.admin.findUnique.mockResolvedValue(testAdmin)

      // Mock password comparison success
      const bcrypt = require('bcryptjs')
      bcrypt.compare = jest.fn().mockResolvedValue(true)

      // Mock JWT generation error
      const { generateToken } = require('@/lib/jwt')
      generateToken.mockImplementation(() => {
        throw new Error('JWT generation failed')
      })

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
          password: 'password123',
        },
      })

      const response = await POST(req)
      await expectApiError(response, 500, 'INTERNAL_ERROR')
    })

    it('should log audit trail for successful login', async () => {
      const testAdmin = adminFactory.build({
        email: 'test@example.com',
        password: '$2a$10$hashedpassword',
        isActive: true,
      })

      mockDb.admin.findUnique.mockResolvedValue(testAdmin)

      // Mock password comparison
      const bcrypt = require('bcryptjs')
      bcrypt.compare = jest.fn().mockResolvedValue(true)

      // Mock JWT token generation
      const { generateToken } = require('@/lib/jwt')
      generateToken.mockReturnValue('mock-jwt-token')

      // Mock audit logger
      const { logAuditEvent } = require('@/lib/audit-logger')
      logAuditEvent.mockResolvedValue(undefined)

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
          password: 'password123',
        },
      })

      await POST(req)

      expect(logAuditEvent).toHaveBeenCalledWith({
        adminId: testAdmin.id,
        action: 'LOGIN',
        entityType: 'admin',
        entityId: testAdmin.id,
        description: 'Admin logged in successfully',
      })
    })

    it('should log audit trail for failed login attempts', async () => {
      mockDb.admin.findUnique.mockResolvedValue(null)

      // Mock audit logger
      const { logAuditEvent } = require('@/lib/audit-logger')
      logAuditEvent.mockResolvedValue(undefined)

      const req = createMockRequest('/api/auth/login', {
        method: 'POST',
        body: {
          email: 'test@example.com',
          password: 'password123',
        },
      })

      await POST(req)

      expect(logAuditEvent).toHaveBeenCalledWith({
        adminId: null,
        action: 'LOGIN_FAILED',
        entityType: 'admin',
        entityId: null,
        description: 'Failed login attempt for email: test@example.com',
      })
    })
  })
})