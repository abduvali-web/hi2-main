/**
 * OpenAPI/Swagger documentation generator
 */

import { OpenAPIRegistry, OpenAPISpec } from '@asteasolutions/openapi-schema'
import { z } from 'zod'

// OpenAPI specification
const openApiSpec: OpenAPISpec = {
  openapi: '3.0.3',
  info: {
    title: 'Delivery Management System API',
    version: '1.0.0',
    description: 'A comprehensive delivery management system with multi-tier admin hierarchy',
    contact: {
      name: 'API Support',
      email: 'support@delivery-system.com',
      url: 'https://delivery-system.com/support',
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: process.env.NODE_ENV === 'production' 
        ? 'https://api.delivery-system.com' 
        : 'http://localhost:3000/api',
      description: process.env.NODE_ENV === 'production' 
        ? 'Production server' 
        : 'Development server',
    },
  ],
  paths: {},
  components: {
    schemas: {},
    responses: {},
    securitySchemes: {},
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: [
    {
      name: 'Authentication',
      description: 'Authentication and authorization endpoints',
    },
    {
      name: 'Orders',
      description: 'Order management endpoints',
    },
    {
      name: 'Customers',
      description: 'Customer management endpoints',
    },
    {
      name: 'Admins',
      description: 'Admin user management endpoints',
    },
    {
      name: 'Statistics',
      description: 'Analytics and statistics endpoints',
    },
    {
      name: 'System',
      description: 'System health and utility endpoints',
    },
  ],
}

// Common schemas
const commonSchemas = {
  // Error response schema
  errorResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: false,
      },
      error: {
        type: 'object',
        properties: {
          code: {
            type: 'string',
            example: 'VALIDATION_ERROR',
          },
          message: {
            type: 'string',
            example: 'Invalid input data',
          },
          details: {
            type: 'object',
            example: {
              field: 'email',
              issue: 'Invalid format',
            },
          },
        },
      },
      meta: {
        type: 'object',
        properties: {
          timestamp: {
            type: 'string',
            format: 'date-time',
            example: '2024-01-01T00:00:00.000Z',
          },
        },
      },
    },
  },

  // Success response schema
  successResponse: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: true,
      },
      data: {
        type: 'object',
      },
      meta: {
        type: 'object',
        properties: {
          timestamp: {
            type: 'string',
            format: 'date-time',
            example: '2024-01-01T00:00:00.000Z',
          },
        },
      },
    },
  },

  // Pagination schema
  pagination: {
    type: 'object',
    properties: {
      page: {
        type: 'integer',
        example: 1,
      },
      limit: {
        type: 'integer',
        example: 20,
      },
      total: {
        type: 'integer',
        example: 100,
      },
      totalPages: {
        type: 'integer',
        example: 5,
      },
      hasNextPage: {
        type: 'boolean',
        example: true,
      },
      hasPreviousPage: {
        type: 'boolean',
        example: false,
      },
    },
  },

  // Admin schema
  admin: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        format: 'uuid',
        example: 'admin-123',
      },
      email: {
        type: 'string',
        format: 'email',
        example: 'admin@example.com',
      },
      name: {
        type: 'string',
        example: 'John Doe',
      },
      role: {
        type: 'string',
        enum: ['SUPER_ADMIN', 'MIDDLE_ADMIN', 'LOW_ADMIN', 'COURIER'],
        example: 'MIDDLE_ADMIN',
      },
      isActive: {
        type: 'boolean',
        example: true,
      },
      createdBy: {
        type: 'string',
        format: 'uuid',
        nullable: true,
      },
      createdAt: {
        type: 'string',
        format: 'date-time',
        example: '2024-01-01T00:00:00.000Z',
      },
      updatedAt: {
        type: 'string',
        format: 'date-time',
        example: '2024-01-01T00:00:00.000Z',
      },
    },
  },

  // Customer schema
  customer: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        format: 'uuid',
        example: 'customer-123',
      },
      name: {
        type: 'string',
        example: 'Jane Smith',
      },
      phone: {
        type: 'string',
        example: '+1234567890',
      },
      address: {
        type: 'string',
        example: '123 Main St, City, State',
      },
      preferences: {
        type: 'string',
        nullable: true,
        example: 'Leave at door',
      },
      orderPattern: {
        type: 'string',
        nullable: true,
        enum: ['daily', 'every_other_day_even', 'every_other_day_odd'],
      },
      isActive: {
        type: 'boolean',
        example: true,
      },
      createdAt: {
        type: 'string',
        format: 'date-time',
        example: '2024-01-01T00:00:00.000Z',
      },
      updatedAt: {
        type: 'string',
        format: 'date-time',
        example: '2024-01-01T00:00:00.000Z',
      },
    },
  },

  // Order schema
  order: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        format: 'uuid',
        example: 'order-123',
      },
      orderNumber: {
        type: 'integer',
        example: 1001,
      },
      customerId: {
        type: 'string',
        format: 'uuid',
        example: 'customer-123',
      },
      adminId: {
        type: 'string',
        format: 'uuid',
        example: 'admin-123',
      },
      courierId: {
        type: 'string',
        format: 'uuid',
        nullable: true,
      },
      deliveryAddress: {
        type: 'string',
        example: '123 Main St, City, State',
      },
      deliveryDate: {
        type: 'string',
        format: 'date',
        example: '2024-12-25',
      },
      deliveryTime: {
        type: 'string',
        enum: ['morning', 'afternoon', 'evening'],
        example: 'morning',
      },
      quantity: {
        type: 'integer',
        minimum: 1,
        example: 2,
      },
      calories: {
        type: 'integer',
        minimum: 1,
        example: 1000,
      },
      specialFeatures: {
        type: 'string',
        nullable: true,
        example: 'Extra napkins',
      },
      paymentStatus: {
        type: 'string',
        enum: ['PAID', 'UNPAID'],
        example: 'PAID',
      },
      paymentMethod: {
        type: 'string',
        enum: ['CARD', 'CASH'],
        example: 'CARD',
      },
      orderStatus: {
        type: 'string',
        enum: ['PENDING', 'IN_DELIVERY', 'PAUSED', 'DELIVERED', 'FAILED'],
        example: 'PENDING',
      },
      isPrepaid: {
        type: 'boolean',
        example: false,
      },
      deliveredAt: {
        type: 'string',
        format: 'date-time',
        nullable: true,
      },
      createdAt: {
        type: 'string',
        format: 'date-time',
        example: '2024-01-01T00:00:00.000Z',
      },
      updatedAt: {
        type: 'string',
        format: 'date-time',
        example: '2024-01-01T00:00:00.000Z',
      },
    },
  },

  // Action log schema
  actionLog: {
    type: 'object',
    properties: {
      id: {
        type: 'string',
        format: 'uuid',
        example: 'log-123',
      },
      adminId: {
        type: 'string',
        format: 'uuid',
        example: 'admin-123',
      },
      action: {
        type: 'string',
        example: 'CREATE_ORDER',
      },
      entityType: {
        type: 'string',
        example: 'order',
      },
      entityId: {
        type: 'string',
        example: 'order-123',
      },
      oldValues: {
        type: 'string',
        nullable: true,
      },
      newValues: {
        type: 'string',
        nullable: true,
      },
      description: {
        type: 'string',
        nullable: true,
      },
      createdAt: {
        type: 'string',
        format: 'date-time',
        example: '2024-01-01T00:00:00.000Z',
      },
    },
  },
}

// Register common schemas
Object.entries(commonSchemas).forEach(([name, schema]) => {
  OpenAPIRegistry.registerSchema(name, schema)
})

/**
 * Register authentication endpoints
 */
export function registerAuthEndpoints() {
  // Login endpoint
  OpenAPIRegistry.registerPath('POST', '/auth/login', {
    summary: 'User login',
    description: 'Authenticate user with email and password',
    tags: ['Authentication'],
    requestBody: {
      description: 'Login credentials',
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['email', 'password'],
            properties: {
              email: {
                type: 'string',
                format: 'email',
                description: 'User email address',
                example: 'admin@example.com',
              },
              password: {
                type: 'string',
                format: 'password',
                description: 'User password',
                example: 'password123',
              },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description: 'Login successful',
        content: {
          'application/json': {
            schema: {
              ...commonSchemas.successResponse,
              properties: {
                data: {
                  type: 'object',
                  properties: {
                    user: { $ref: '#/components/schemas/admin' },
                    token: {
                      type: 'string',
                      description: 'JWT access token',
                      example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                    },
                  },
                },
              },
            },
          },
        },
      },
      401: {
        description: 'Invalid credentials',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
      422: {
        description: 'Validation error',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
    },
  })

  // Logout endpoint
  OpenAPIRegistry.registerPath('POST', '/auth/logout', {
    summary: 'User logout',
    description: 'Logout user and invalidate session',
    tags: ['Authentication'],
    security: [{ bearerAuth: [] }],
    responses: {
      200: {
        description: 'Logout successful',
        content: {
          'application/json': {
            schema: commonSchemas.successResponse,
          },
        },
      },
    },
  })

  // Refresh token endpoint
  OpenAPIRegistry.registerPath('POST', '/auth/refresh', {
    summary: 'Refresh access token',
    description: 'Refresh access token using refresh token',
    tags: ['Authentication'],
    requestBody: {
      description: 'Refresh token',
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['refreshToken'],
            properties: {
              refreshToken: {
                type: 'string',
                description: 'Refresh token',
                example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
              },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description: 'Token refreshed successfully',
        content: {
          'application/json': {
            schema: {
              ...commonSchemas.successResponse,
              properties: {
                data: {
                  type: 'object',
                  properties: {
                    accessToken: {
                      type: 'string',
                      description: 'New JWT access token',
                    },
                    refreshToken: {
                      type: 'string',
                      description: 'New refresh token',
                    },
                  },
                },
              },
            },
          },
        },
      },
      401: {
        description: 'Invalid refresh token',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
    },
  })
}

/**
 * Register order endpoints
 */
export function registerOrderEndpoints() {
  // Get orders
  OpenAPIRegistry.registerPath('GET', '/orders', {
    summary: 'Get orders list',
    description: 'Retrieve paginated list of orders with optional filtering',
    tags: ['Orders'],
    security: [{ bearerAuth: [] }],
    parameters: [
      {
        name: 'page',
        in: 'query',
        description: 'Page number for pagination',
        schema: { type: 'integer', minimum: 1, default: 1 },
      },
      {
        name: 'limit',
        in: 'query',
        description: 'Number of items per page',
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      },
      {
        name: 'status',
        in: 'query',
        description: 'Filter by order status',
        schema: {
          type: 'string',
          enum: ['PENDING', 'IN_DELIVERY', 'PAUSED', 'DELIVERED', 'FAILED'],
        },
      },
      {
        name: 'startDate',
        in: 'query',
        description: 'Filter by start date',
        schema: { type: 'string', format: 'date' },
      },
      {
        name: 'endDate',
        in: 'query',
        description: 'Filter by end date',
        schema: { type: 'string', format: 'date' },
      },
      {
        name: 'customerId',
        in: 'query',
        description: 'Filter by customer ID',
        schema: { type: 'string', format: 'uuid' },
      },
    ],
    responses: {
      200: {
        description: 'Orders retrieved successfully',
        content: {
          'application/json': {
            schema: {
              ...commonSchemas.successResponse,
              properties: {
                data: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/order' },
                },
                pagination: { $ref: '#/components/schemas/pagination' },
              },
            },
          },
        },
      },
      401: {
        description: 'Unauthorized',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
    },
  })

  // Create order
  OpenAPIRegistry.registerPath('POST', '/orders', {
    summary: 'Create new order',
    description: 'Create a new order with the provided details',
    tags: ['Orders'],
    security: [{ bearerAuth: [] }],
    requestBody: {
      description: 'Order details',
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['customerId', 'deliveryAddress', 'deliveryDate', 'deliveryTime', 'quantity', 'calories', 'paymentMethod'],
            properties: {
              customerId: {
                type: 'string',
                format: 'uuid',
                description: 'Customer ID',
              },
              deliveryAddress: {
                type: 'string',
                description: 'Delivery address',
              },
              deliveryDate: {
                type: 'string',
                format: 'date',
                description: 'Delivery date',
              },
              deliveryTime: {
                type: 'string',
                enum: ['morning', 'afternoon', 'evening'],
                description: 'Delivery time preference',
              },
              quantity: {
                type: 'integer',
                minimum: 1,
                description: 'Order quantity',
              },
              calories: {
                type: 'integer',
                minimum: 1,
                description: 'Total calories',
              },
              specialFeatures: {
                type: 'string',
                description: 'Special delivery instructions',
              },
              paymentMethod: {
                type: 'string',
                enum: ['CARD', 'CASH'],
                description: 'Payment method',
              },
            },
          },
        },
      },
    },
    responses: {
      201: {
        description: 'Order created successfully',
        content: {
          'application/json': {
            schema: {
              ...commonSchemas.successResponse,
              properties: {
                data: { $ref: '#/components/schemas/order' },
              },
            },
          },
        },
      },
      400: {
        description: 'Bad request',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
      401: {
        description: 'Unauthorized',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
      422: {
        description: 'Validation error',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
    },
  })

  // Get order by ID
  OpenAPIRegistry.registerPath('GET', '/orders/{orderId}', {
    summary: 'Get order by ID',
    description: 'Retrieve a specific order by its ID',
    tags: ['Orders'],
    security: [{ bearerAuth: [] }],
    parameters: [
      {
        name: 'orderId',
        in: 'path',
        required: true,
        description: 'Order ID',
        schema: { type: 'string', format: 'uuid' },
      },
    ],
    responses: {
      200: {
        description: 'Order retrieved successfully',
        content: {
          'application/json': {
            schema: {
              ...commonSchemas.successResponse,
              properties: {
                data: { $ref: '#/components/schemas/order' },
              },
            },
          },
        },
      },
      404: {
        description: 'Order not found',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
      401: {
        description: 'Unauthorized',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
    },
  })
}

/**
 * Register customer endpoints
 */
export function registerCustomerEndpoints() {
  // Get customers
  OpenAPIRegistry.registerPath('GET', '/customers', {
    summary: 'Get customers list',
    description: 'Retrieve paginated list of customers',
    tags: ['Customers'],
    security: [{ bearerAuth: [] }],
    parameters: [
      {
        name: 'page',
        in: 'query',
        description: 'Page number for pagination',
        schema: { type: 'integer', minimum: 1, default: 1 },
      },
      {
        name: 'limit',
        in: 'query',
        description: 'Number of items per page',
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      },
      {
        name: 'search',
        in: 'query',
        description: 'Search customers by name or phone',
        schema: { type: 'string' },
      },
      {
        name: 'isActive',
        in: 'query',
        description: 'Filter by active status',
        schema: { type: 'boolean' },
      },
    ],
    responses: {
      200: {
        description: 'Customers retrieved successfully',
        content: {
          'application/json': {
            schema: {
              ...commonSchemas.successResponse,
              properties: {
                data: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/customer' },
                },
                pagination: { $ref: '#/components/schemas/pagination' },
              },
            },
          },
        },
      },
      401: {
        description: 'Unauthorized',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
    },
  })
}

/**
 * Register admin endpoints
 */
export function registerAdminEndpoints() {
  // Get admins
  OpenAPIRegistry.registerPath('GET', '/admins', {
    summary: 'Get admins list',
    description: 'Retrieve paginated list of admin users',
    tags: ['Admins'],
    security: [{ bearerAuth: [] }],
    parameters: [
      {
        name: 'page',
        in: 'query',
        description: 'Page number for pagination',
        schema: { type: 'integer', minimum: 1, default: 1 },
      },
      {
        name: 'limit',
        in: 'query',
        description: 'Number of items per page',
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      },
      {
        name: 'role',
        in: 'query',
        description: 'Filter by admin role',
        schema: {
          type: 'string',
          enum: ['SUPER_ADMIN', 'MIDDLE_ADMIN', 'LOW_ADMIN', 'COURIER'],
        },
      },
      {
        name: 'isActive',
        in: 'query',
        description: 'Filter by active status',
        schema: { type: 'boolean' },
      },
    ],
    responses: {
      200: {
        description: 'Admins retrieved successfully',
        content: {
          'application/json': {
            schema: {
              ...commonSchemas.successResponse,
              properties: {
                data: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/admin' },
                },
                pagination: { $ref: '#/components/schemas/pagination' },
              },
            },
          },
        },
      },
      401: {
        description: 'Unauthorized',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
    },
  })
}

/**
 * Register statistics endpoints
 */
export function registerStatisticsEndpoints() {
  // Get dashboard statistics
  OpenAPIRegistry.registerPath('GET', '/statistics/dashboard', {
    summary: 'Get dashboard statistics',
    description: 'Retrieve comprehensive dashboard statistics',
    tags: ['Statistics'],
    security: [{ bearerAuth: [] }],
    responses: {
      200: {
        description: 'Statistics retrieved successfully',
        content: {
          'application/json': {
            schema: {
              ...commonSchemas.successResponse,
              properties: {
                data: {
                  type: 'object',
                  properties: {
                    totalOrders: { type: 'integer', example: 150 },
                    pendingOrders: { type: 'integer', example: 25 },
                    deliveredOrders: { type: 'integer', example: 120 },
                    totalCustomers: { type: 'integer', example: 80 },
                    activeCustomers: { type: 'integer', example: 75 },
                    totalAdmins: { type: 'integer', example: 10 },
                    activeAdmins: { type: 'integer', example: 8 },
                    revenue: { type: 'number', example: 15000.50 },
                    averageDeliveryTime: { type: 'number', example: 2.5 },
                  },
                },
              },
            },
          },
        },
      },
      401: {
        description: 'Unauthorized',
        content: {
          'application/json': {
            schema: commonSchemas.errorResponse,
          },
        },
      },
    },
  })
}

/**
 * Register system endpoints
 */
export function registerSystemEndpoints() {
  // Health check
  OpenAPIRegistry.registerPath('GET', '/health', {
    summary: 'Health check',
    description: 'Check system health status',
    tags: ['System'],
    responses: {
      200: {
        description: 'System is healthy',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                status: { type: 'string', example: 'healthy' },
                timestamp: { type: 'string', format: 'date-time' },
                version: { type: 'string', example: '1.0.0' },
                uptime: { type: 'number', example: 3600 },
              },
            },
          },
        },
      },
    },
  })
}

/**
 * Generate complete OpenAPI specification
 */
export function generateOpenAPISpec(): OpenAPISpec {
  // Register all endpoints
  registerAuthEndpoints()
  registerOrderEndpoints()
  registerCustomerEndpoints()
  registerAdminEndpoints()
  registerStatisticsEndpoints()
  registerSystemEndpoints()
  
  // Add security schemes
  openApiSpec.components.securitySchemes = {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'JWT access token',
    },
  }
  
  return OpenAPIRegistry.getSpec()
}

/**
 * Export OpenAPI specification as JSON
 */
export function exportOpenAPIJSON(): string {
  const spec = generateOpenAPISpec()
  return JSON.stringify(spec, null, 2)
}

/**
 * Export OpenAPI specification as YAML
 */
export function exportOpenAPIYAML(): string {
  const spec = generateOpenAPISpec()
  // This would require a YAML library in a real implementation
  return JSON.stringify(spec, null, 2) // Simplified for this example
}

/**
 * Get OpenAPI specification for API docs
 */
export function getOpenAPISpec(): OpenAPISpec {
  return generateOpenAPISpec()
}