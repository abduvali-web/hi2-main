/**
 * Test data factories for consistent testing
 */

import { AdminRole, PaymentStatus, PaymentMethod, OrderStatus } from '@prisma/client'

/**
 * Factory for creating test admin users
 */
export const adminFactory = {
  build: (overrides = {}) => ({
    id: 'admin-test-id',
    email: 'admin@test.com',
    password: '$2a$10$hashedpassword',
    name: 'Test Admin',
    role: AdminRole.SUPER_ADMIN,
    isActive: true,
    createdBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  buildMany: (count: number, overrides = {}) =>
    Array.from({ length: count }, (_, i) =>
      adminFactory.build({
        id: `admin-test-id-${i}`,
        email: `admin${i}@test.com`,
        ...overrides,
      })
    ),
}

/**
 * Factory for creating test customers
 */
export const customerFactory = {
  build: (overrides = {}) => ({
    id: 'customer-test-id',
    name: 'Test Customer',
    phone: '+1234567890',
    address: '123 Test Street',
    preferences: null,
    orderPattern: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  buildMany: (count: number, overrides = {}) =>
    Array.from({ length: count }, (_, i) =>
      customerFactory.build({
        id: `customer-test-id-${i}`,
        name: `Customer ${i}`,
        phone: `+123456789${i}`,
        ...overrides,
      })
    ),
}

/**
 * Factory for creating test orders
 */
export const orderFactory = {
  build: (overrides = {}) => ({
    id: 'order-test-id',
    orderNumber: 1,
    customerId: 'customer-test-id',
    adminId: 'admin-test-id',
    courierId: null,
    deliveryAddress: '123 Test Street',
    deliveryDate: new Date(),
    deliveryTime: 'morning',
    quantity: 1,
    calories: 500,
    specialFeatures: null,
    paymentStatus: PaymentStatus.PAID,
    paymentMethod: PaymentMethod.CARD,
    orderStatus: OrderStatus.PENDING,
    isPrepaid: false,
    deliveredAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  buildMany: (count: number, overrides = {}) =>
    Array.from({ length: count }, (_, i) =>
      orderFactory.build({
        id: `order-test-id-${i}`,
        orderNumber: i + 1,
        ...overrides,
      })
    ),
}

/**
 * Factory for creating test action logs
 */
export const actionLogFactory = {
  build: (overrides = {}) => ({
    id: 'action-log-test-id',
    adminId: 'admin-test-id',
    action: 'CREATE_ORDER',
    entityType: 'order',
    entityId: 'order-test-id',
    oldValues: null,
    newValues: JSON.stringify({ status: 'PENDING' }),
    description: 'Created new order',
    createdAt: new Date(),
    ...overrides,
  }),

  buildMany: (count: number, overrides = {}) =>
    Array.from({ length: count }, (_, i) =>
      actionLogFactory.build({
        id: `action-log-test-id-${i}`,
        ...overrides,
      })
    ),
}

/**
 * Factory for creating test interface configs
 */
export const interfaceConfigFactory = {
  build: (overrides = {}) => ({
    id: 'interface-config-test-id',
    adminId: 'admin-test-id',
    buttonConfig: JSON.stringify({
      createOrder: { visible: true, position: 'top' },
      editOrder: { visible: true, position: 'middle' },
      deleteOrder: { visible: false, position: 'bottom' },
    }),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),
}

/**
 * Factory for creating test event dispatches
 */
export const eventDispatchFactory = {
  build: (overrides = {}) => ({
    id: 'event-dispatch-test-id',
    orderId: 'order-test-id',
    eventName: 'ORDER_CREATED',
    createdAt: new Date(),
    ...overrides,
  }),

  buildMany: (count: number, overrides = {}) =>
    Array.from({ length: count }, (_, i) =>
      eventDispatchFactory.build({
        id: `event-dispatch-test-id-${i}`,
        orderId: `order-test-id-${i}`,
        ...overrides,
      })
    ),
}

/**
 * Helper to create related data for complex scenarios
 */
export const createRelatedTestData = () => {
  const admin = adminFactory.build()
  const customer = customerFactory.build()
  const order = orderFactory.build({
    adminId: admin.id,
    customerId: customer.id,
  })
  const actionLog = actionLogFactory.build({
    adminId: admin.id,
    entityId: order.id,
  })

  return {
    admin,
    customer,
    order,
    actionLog,
  }
}

/**
 * Helper to create paginated test data
 */
export const createPaginatedData = <T>(
  factory: { buildMany: (count: number, overrides?: any) => T[] },
  page: number = 1,
  limit: number = 10,
  total?: number,
  overrides = {}
) => {
  const totalCount = total ?? page * limit
  const data = factory.buildMany(limit, overrides)
  const hasNextPage = page * limit < totalCount
  const hasPreviousPage = page > 1

  return {
    data,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.ceil(totalCount / limit),
      hasNextPage,
      hasPreviousPage,
    },
  }
}