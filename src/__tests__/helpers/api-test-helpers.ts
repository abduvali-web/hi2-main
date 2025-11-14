/**
 * API testing utilities and helpers
 */

import { NextRequest } from 'next/server'
import { createMocks } from 'node-mocks-http'
import { adminFactory, customerFactory, orderFactory } from '../factories'

/**
 * Create a mock NextRequest with optional body and headers
 */
export const createMockRequest = (
  url: string,
  options: {
    method?: string
    body?: any
    headers?: Record<string, string>
    user?: any
  } = {}
): NextRequest => {
  const { method = 'GET', body, headers = {}, user } = options

  const req = createMocks({
    method,
    url,
    body,
    headers: {
      'content-type': 'application/json',
      ...headers,
    },
  }).req as any

  // Add user to request if provided
  if (user) {
    req.user = user
  }

  return req as NextRequest
}

/**
 * Create authenticated request with mock user
 */
export const createAuthenticatedRequest = (
  url: string,
  options: Omit<Parameters<typeof createMockRequest>[1], 'user'> & {
    userRole?: string
  } = {}
) => {
  const { userRole = 'SUPER_ADMIN', ...rest } = options
  const user = adminFactory.build({ role: userRole as any })

  return createMockRequest(url, { ...rest, user })
}

/**
 * Helper to test API responses
 */
export const expectApiResponse = async (
  response: Response,
  expectedStatus: number,
  expectedData?: any
) => {
  expect(response.status).toBe(expectedStatus)
  
  const json = await response.json()
  
  if (expectedStatus >= 200 && expectedStatus < 300) {
    expect(json.success).toBe(true)
    if (expectedData !== undefined) {
      expect(json.data).toEqual(expectedData)
    }
  } else {
    expect(json.success).toBe(false)
    expect(json.error).toBeDefined()
  }
  
  expect(json.meta).toBeDefined()
  expect(json.meta.timestamp).toBeDefined()
  
  return json
}

/**
 * Helper to test API error responses
 */
export const expectApiError = async (
  response: Response,
  expectedStatus: number,
  expectedErrorCode?: string,
  expectedErrorMessage?: string
) => {
  expect(response.status).toBe(expectedStatus)
  
  const json = await response.json()
  expect(json.success).toBe(false)
  expect(json.error).toBeDefined()
  
  if (expectedErrorCode) {
    expect(json.error.code).toBe(expectedErrorCode)
  }
  
  if (expectedErrorMessage) {
    expect(json.error.message).toBe(expectedErrorMessage)
  }
  
  return json
}

/**
 * Mock database operations for testing
 */
export const mockDbOperations = {
  admin: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  customer: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  order: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  actionLog: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
}

/**
 * Setup database mocks for tests
 */
export const setupDatabaseMocks = () => {
  const { db } = require('@/lib/db')
  
  Object.keys(mockDbOperations).forEach(model => {
    Object.keys(mockDbOperations[model as keyof typeof mockDbOperations]).forEach(operation => {
      (db[model as keyof typeof mockDbOperations] as any)[operation] = 
        mockDbOperations[model as keyof typeof mockDbOperations][operation as keyof typeof mockDbOperations[typeof model]]
    })
  })
  
  return mockDbOperations
}

/**
 * Reset all database mocks
 */
export const resetDatabaseMocks = () => {
  Object.values(mockDbOperations).forEach(model => {
    Object.values(model).forEach(mock => {
      mock.mockReset()
    })
  })
}

/**
 * Create test data for API endpoints
 */
export const createTestData = {
  admin: (overrides = {}) => adminFactory.build(overrides),
  customer: (overrides = {}) => customerFactory.build(overrides),
  order: (overrides = {}) => orderFactory.build(overrides),
  
  // Create related data for complex scenarios
  orderWithRelations: (overrides = {}) => {
    const admin = adminFactory.build()
    const customer = customerFactory.build()
    const order = orderFactory.build({
      adminId: admin.id,
      customerId: customer.id,
      ...overrides,
    })
    
    return { admin, customer, order }
  },
}

/**
 * Common test scenarios for API endpoints
 */
export const commonTestScenarios = {
  // Test unauthorized access
  unauthorized: async (handler: Function, url: string, method = 'GET') => {
    const req = createMockRequest(url, { method })
    const response = await handler(req)
    await expectApiError(response, 401, 'UNAUTHORIZED')
  },

  // Test forbidden access
  forbidden: async (handler: Function, url: string, userRole = 'LOW_ADMIN', method = 'GET') => {
    const req = createAuthenticatedRequest(url, { method, userRole })
    const response = await handler(req)
    await expectApiError(response, 403, 'FORBIDDEN')
  },

  // Test validation errors
  validationError: async (handler: Function, url: string, invalidData: any, method = 'POST') => {
    const req = createAuthenticatedRequest(url, { method, body: invalidData })
    const response = await handler(req)
    await expectApiError(response, 422, 'VALIDATION_ERROR')
  },

  // Test not found
  notFound: async (handler: Function, url: string, method = 'GET') => {
    const req = createAuthenticatedRequest(url, { method })
    const response = await handler(req)
    await expectApiError(response, 404, 'NOT_FOUND')
  },
}

/**
 * Performance testing helpers
 */
export const performanceHelpers = {
  // Measure response time
  measureResponseTime: async (handler: Function, req: NextRequest) => {
    const start = performance.now()
    const response = await handler(req)
    const end = performance.now()
    
    return {
      response,
      duration: end - start,
    }
  },

  // Test response time is within acceptable limits
  expectFastResponse: async (handler: Function, req: NextRequest, maxMs = 1000) => {
    const { response, duration } = await performanceHelpers.measureResponseTime(handler, req)
    expect(duration).toBeLessThan(maxMs)
    return response
  },
}

/**
 * Security testing helpers
 */
export const securityHelpers = {
  // Test SQL injection attempts
  testSqlInjection: async (handler: Function, url: string, param: string) => {
    const sqlInjectionPayloads = [
      "'; DROP TABLE admins; --",
      "' OR '1'='1",
      "1' UNION SELECT * FROM admins --",
      "'; INSERT INTO admins (email, password) VALUES ('hacker@evil.com', 'password'); --",
    ]

    for (const payload of sqlInjectionPayloads) {
      const req = createAuthenticatedRequest(`${url}?${param}=${encodeURIComponent(payload)}`)
      const response = await handler(req)
      
      // Should not return 500 (which would indicate SQL error)
      expect(response.status).not.toBe(500)
    }
  },

  // Test XSS attempts
  testXss: async (handler: Function, url: string, method = 'POST') => {
    const xssPayloads = [
      '<script>alert("xss")</script>',
      'javascript:alert("xss")',
      '<img src="x" onerror="alert(1)">',
      '"><script>alert(1)</script>',
    ]

    for (const payload of xssPayloads) {
      const req = createAuthenticatedRequest(url, { 
        method, 
        body: { data: payload } 
      })
      const response = await handler(req)
      
      const json = await response.json()
      const responseText = JSON.stringify(json)
      
      // Response should not contain the unescaped script
      expect(responseText).not.toContain('<script>')
    }
  },
}