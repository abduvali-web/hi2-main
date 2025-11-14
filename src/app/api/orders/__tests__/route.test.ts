/**
 * Unit tests for orders API
 */

import { GET, POST } from '../route'
import { createAuthenticatedRequest, expectApiResponse, expectApiError, setupDatabaseMocks, resetDatabaseMocks } from '@/__tests__/helpers/api-test-helpers'
import { orderFactory, adminFactory, customerFactory } from '@/__tests__/factories'

// Mock dependencies
jest.mock('@/lib/auth-middleware')
jest.mock('@/lib/validation')
jest.mock('@/lib/audit-logger')
jest.mock('@/lib/logger')

describe('/api/orders', () => {
  let mockDb: any

  beforeEach(() => {
    mockDb = setupDatabaseMocks()
    jest.clearAllMocks()
  })

  afterEach(() => {
    resetDatabaseMocks()
  })

  describe('GET /api/orders', () => {
    it('should return orders for authenticated admin', async () => {
      const testAdmin = adminFactory.build({ role: 'SUPER_ADMIN' })
      const testOrders = orderFactory.buildMany(5)

      mockDb.order.findMany.mockResolvedValue(testOrders)

      const req = createAuthenticatedRequest('/api/orders', { userRole: 'SUPER_ADMIN' })
      const response = await GET(req)
      const json = await expectApiResponse(response, 200)

      expect(json.data).toEqual(testOrders)
      expect(mockDb.order.findMany).toHaveBeenCalledWith({
        include: {
          customer: true,
          admin: true,
          courier: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      })
    })

    it('should return paginated orders', async () => {
      const testAdmin = adminFactory.build({ role: 'SUPER_ADMIN' })
      const testOrders = orderFactory.buildMany(10)

      mockDb.order.findMany.mockResolvedValue(testOrders)
      mockDb.order.count.mockResolvedValue(25)

      const req = createAuthenticatedRequest('/api/orders?page=1&limit=10', { userRole: 'SUPER_ADMIN' })
      const response = await GET(req)
      const json = await expectApiResponse(response, 200)

      expect(json.data).toEqual(testOrders)
      expect(json.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 25,
        totalPages: 3,
        hasNextPage: true,
        hasPreviousPage: false,
      })
    })

    it('should filter orders by status', async () => {
      const testOrders = orderFactory.buildMany(3, { orderStatus: 'PENDING' })

      mockDb.order.findMany.mockResolvedValue(testOrders)

      const req = createAuthenticatedRequest('/api/orders?status=PENDING', { userRole: 'SUPER_ADMIN' })
      const response = await GET(req)
      const json = await expectApiResponse(response, 200)

      expect(json.data).toEqual(testOrders)
      expect(mockDb.order.findMany).toHaveBeenCalledWith({
        where: {
          orderStatus: 'PENDING',
        },
        include: {
          customer: true,
          admin: true,
          courier: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      })
    })

    it('should filter orders by date range', async () => {
      const testOrders = orderFactory.buildMany(3)

      mockDb.order.findMany.mockResolvedValue(testOrders)

      const req = createAuthenticatedRequest(
        '/api/orders?startDate=2024-01-01&endDate=2024-01-31',
        { userRole: 'SUPER_ADMIN' }
      )
      const response = await GET(req)
      const json = await expectApiResponse(response, 200)

      expect(json.data).toEqual(testOrders)
      expect(mockDb.order.findMany).toHaveBeenCalledWith({
        where: {
          deliveryDate: {
            gte: new Date('2024-01-01'),
            lte: new Date('2024-01-31'),
          },
        },
        include: {
          customer: true,
          admin: true,
          courier: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      })
    })

    it('should return only orders for low admin', async () => {
      const testAdmin = adminFactory.build({ role: 'LOW_ADMIN', id: 'low-admin-id' })
      const testOrders = orderFactory.buildMany(3, { adminId: 'low-admin-id' })

      mockDb.order.findMany.mockResolvedValue(testOrders)

      const req = createAuthenticatedRequest('/api/orders', { userRole: 'LOW_ADMIN' })
      const response = await GET(req)
      const json = await expectApiResponse(response, 200)

      expect(json.data).toEqual(testOrders)
      expect(mockDb.order.findMany).toHaveBeenCalledWith({
        where: {
          adminId: 'low-admin-id',
        },
        include: {
          customer: true,
          admin: true,
          courier: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      })
    })

    it('should handle database errors', async () => {
      mockDb.order.findMany.mockRejectedValue(new Error('Database connection failed'))

      const req = createAuthenticatedRequest('/api/orders', { userRole: 'SUPER_ADMIN' })
      const response = await GET(req)
      await expectApiError(response, 500, 'INTERNAL_ERROR')
    })
  })

  describe('POST /api/orders', () => {
    it('should create a new order successfully', async () => {
      const testAdmin = adminFactory.build({ role: 'MIDDLE_ADMIN', id: 'admin-id' })
      const testCustomer = customerFactory.build({ id: 'customer-id' })
      const newOrderData = {
        customerId: 'customer-id',
        deliveryAddress: '123 Test Street',
        deliveryDate: '2024-12-25',
        deliveryTime: 'morning',
        quantity: 2,
        calories: 1000,
        paymentMethod: 'CARD',
      }

      const createdOrder = orderFactory.build({
        ...newOrderData,
        adminId: 'admin-id',
        orderNumber: 1,
        paymentStatus: 'UNPAID',
        orderStatus: 'PENDING',
      })

      mockDb.customer.findUnique.mockResolvedValue(testCustomer)
      mockDb.order.findFirst.mockResolvedValue(null) // No existing order number
      mockDb.order.create.mockResolvedValue(createdOrder)

      const req = createAuthenticatedRequest('/api/orders', {
        method: 'POST',
        body: newOrderData,
        userRole: 'MIDDLE_ADMIN',
      })

      const response = await POST(req)
      const json = await expectApiResponse(response, 201)

      expect(json.data).toEqual(createdOrder)
      expect(mockDb.order.create).toHaveBeenCalledWith({
        data: {
          ...newOrderData,
          adminId: 'admin-id',
          orderNumber: 1,
          paymentStatus: 'UNPAID',
          orderStatus: 'PENDING',
          deliveryDate: new Date('2024-12-25'),
        },
        include: {
          customer: true,
          admin: true,
          courier: true,
        },
      })
    })

    it('should reject order creation for low admin', async () => {
      const newOrderData = {
        customerId: 'customer-id',
        deliveryAddress: '123 Test Street',
        deliveryDate: '2024-12-25',
        deliveryTime: 'morning',
        quantity: 2,
        calories: 1000,
        paymentMethod: 'CARD',
      }

      const req = createAuthenticatedRequest('/api/orders', {
        method: 'POST',
        body: newOrderData,
        userRole: 'LOW_ADMIN',
      })

      const response = await POST(req)
      await expectApiError(response, 403, 'FORBIDDEN')
    })

    it('should validate required fields', async () => {
      const invalidOrderData = {
        deliveryAddress: '123 Test Street',
        // Missing customerId, deliveryDate, etc.
      }

      const req = createAuthenticatedRequest('/api/orders', {
        method: 'POST',
        body: invalidOrderData,
        userRole: 'MIDDLE_ADMIN',
      })

      const response = await POST(req)
      await expectApiError(response, 422, 'VALIDATION_ERROR')
    })

    it('should validate customer exists', async () => {
      const newOrderData = {
        customerId: 'nonexistent-customer',
        deliveryAddress: '123 Test Street',
        deliveryDate: '2024-12-25',
        deliveryTime: 'morning',
        quantity: 2,
        calories: 1000,
        paymentMethod: 'CARD',
      }

      mockDb.customer.findUnique.mockResolvedValue(null)

      const req = createAuthenticatedRequest('/api/orders', {
        method: 'POST',
        body: newOrderData,
        userRole: 'MIDDLE_ADMIN',
      })

      const response = await POST(req)
      await expectApiError(response, 404, 'CUSTOMER_NOT_FOUND')
    })

    it('should validate delivery date is in the future', async () => {
      const pastDate = new Date()
      pastDate.setDate(pastDate.getDate() - 1)

      const newOrderData = {
        customerId: 'customer-id',
        deliveryAddress: '123 Test Street',
        deliveryDate: pastDate.toISOString().split('T')[0],
        deliveryTime: 'morning',
        quantity: 2,
        calories: 1000,
        paymentMethod: 'CARD',
      }

      const req = createAuthenticatedRequest('/api/orders', {
        method: 'POST',
        body: newOrderData,
        userRole: 'MIDDLE_ADMIN',
      })

      const response = await POST(req)
      await expectApiError(response, 422, 'VALIDATION_ERROR')
    })

    it('should handle database errors during creation', async () => {
      const newOrderData = {
        customerId: 'customer-id',
        deliveryAddress: '123 Test Street',
        deliveryDate: '2024-12-25',
        deliveryTime: 'morning',
        quantity: 2,
        calories: 1000,
        paymentMethod: 'CARD',
      }

      const testCustomer = customerFactory.build({ id: 'customer-id' })
      mockDb.customer.findUnique.mockResolvedValue(testCustomer)
      mockDb.order.findFirst.mockResolvedValue(null)
      mockDb.order.create.mockRejectedValue(new Error('Database connection failed'))

      const req = createAuthenticatedRequest('/api/orders', {
        method: 'POST',
        body: newOrderData,
        userRole: 'MIDDLE_ADMIN',
      })

      const response = await POST(req)
      await expectApiError(response, 500, 'INTERNAL_ERROR')
    })

    it('should log audit trail for order creation', async () => {
      const testAdmin = adminFactory.build({ role: 'MIDDLE_ADMIN', id: 'admin-id' })
      const testCustomer = customerFactory.build({ id: 'customer-id' })
      const newOrderData = {
        customerId: 'customer-id',
        deliveryAddress: '123 Test Street',
        deliveryDate: '2024-12-25',
        deliveryTime: 'morning',
        quantity: 2,
        calories: 1000,
        paymentMethod: 'CARD',
      }

      const createdOrder = orderFactory.build({
        ...newOrderData,
        adminId: 'admin-id',
        orderNumber: 1,
        paymentStatus: 'UNPAID',
        orderStatus: 'PENDING',
      })

      mockDb.customer.findUnique.mockResolvedValue(testCustomer)
      mockDb.order.findFirst.mockResolvedValue(null)
      mockDb.order.create.mockResolvedValue(createdOrder)

      // Mock audit logger
      const { logAuditEvent } = require('@/lib/audit-logger')
      logAuditEvent.mockResolvedValue(undefined)

      const req = createAuthenticatedRequest('/api/orders', {
        method: 'POST',
        body: newOrderData,
        userRole: 'MIDDLE_ADMIN',
      })

      await POST(req)

      expect(logAuditEvent).toHaveBeenCalledWith({
        adminId: 'admin-id',
        action: 'CREATE_ORDER',
        entityType: 'order',
        entityId: createdOrder.id,
        newValues: expect.any(String),
        description: expect.stringContaining('Created new order'),
      })
    })
  })
})