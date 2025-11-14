/**
 * OpenAPI/Swagger Documentation Helper
 * Generates OpenAPI 3.0 specification for your API
 */

export interface OpenAPIEndpoint {
  path: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  summary: string
  description: string
  tags: string[]
  parameters?: OpenAPIParameter[]
  requestBody?: OpenAPIRequestBody
  responses: Record<number, OpenAPIResponse>
  security?: string[]
  deprecated?: boolean
}

export interface OpenAPIParameter {
  name: string
  in: 'query' | 'path' | 'header' | 'cookie'
  required: boolean
  schema: {
    type: string
    example?: any
  }
  description: string
}

export interface OpenAPIRequestBody {
  required: boolean
  content: {
    'application/json': {
      schema: Record<string, any>
    }
  }
}

export interface OpenAPIResponse {
  description: string
  content?: {
    'application/json': {
      schema: Record<string, any>
    }
  }
}

/**
 * Build OpenAPI/Swagger specification
 */
export function buildOpenAPISpec(endpoints: OpenAPIEndpoint[]) {
  const spec = {
    openapi: '3.0.0',
    info: {
      title: 'Hi2 Food Delivery API',
      description: 'API documentation for Hi2 Food Delivery Management System',
      version: '1.0.0',
      contact: {
        name: 'API Support',
        email: 'support@hi2.local',
      },
    },
    servers: [
      {
        url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    paths: {} as Record<string, any>,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'object' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string' },
                message: { type: 'string' },
                details: { type: 'object' },
              },
            },
            meta: {
              type: 'object',
              properties: {
                timestamp: { type: 'string' },
                path: { type: 'string' },
              },
            },
          },
        },
        Error: {
          type: 'object',
          properties: {
            code: { type: 'string' },
            message: { type: 'string' },
            details: { type: 'object' },
          },
        },
      },
    },
  }

  // Build paths from endpoints
  endpoints.forEach((endpoint) => {
    if (!spec.paths[endpoint.path]) {
      spec.paths[endpoint.path] = {}
    }

    const method = endpoint.method.toLowerCase()

    spec.paths[endpoint.path][method] = {
      summary: endpoint.summary,
      description: endpoint.description,
      tags: endpoint.tags,
      operationId: `${method}${endpoint.path.replace(/\//g, '_').replace(/{|}/g, '')}`,
      ...(endpoint.parameters && { parameters: endpoint.parameters }),
      ...(endpoint.requestBody && { requestBody: endpoint.requestBody }),
      responses: endpoint.responses,
      ...(endpoint.security && { security: endpoint.security.map((s) => ({ [s]: [] })) }),
      ...(endpoint.deprecated && { deprecated: endpoint.deprecated }),
    }
  })

  return spec
}

/**
 * Common API response schemas
 */
export const CommonSchemas = {
  SuccessResponse: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      data: { type: 'object' },
      meta: {
        type: 'object',
        properties: {
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
    },
  },

  ErrorResponse: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      error: {
        type: 'object',
        properties: {
          code: { type: 'string' },
          message: { type: 'string' },
          details: { type: 'object' },
        },
      },
      meta: {
        type: 'object',
        properties: {
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
    },
  },

  UnauthorizedError: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      error: {
        type: 'object',
        properties: {
          code: { type: 'string', example: 'UNAUTHORIZED' },
          message: { type: 'string', example: 'Unauthorized access' },
        },
      },
    },
  },

  NotFoundError: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      error: {
        type: 'object',
        properties: {
          code: { type: 'string', example: 'NOT_FOUND' },
          message: { type: 'string', example: 'Resource not found' },
        },
      },
    },
  },

  ValidationError: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      error: {
        type: 'object',
        properties: {
          code: { type: 'string', example: 'VALIDATION_ERROR' },
          message: { type: 'string', example: 'Validation failed' },
          details: {
            type: 'object',
            example: { email: 'Invalid email format' },
          },
        },
      },
    },
  },

  ServerError: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: false },
      error: {
        type: 'object',
        properties: {
          code: { type: 'string', example: 'SERVER_ERROR' },
          message: { type: 'string', example: 'Internal server error' },
        },
      },
    },
  },

  // Domain models
  User: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      email: { type: 'string', format: 'email' },
      name: { type: 'string' },
      role: { type: 'string', enum: ['SUPER_ADMIN', 'MIDDLE_ADMIN', 'LOW_ADMIN', 'COURIER'] },
      isActive: { type: 'boolean' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  Order: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      orderNumber: { type: 'number' },
      customerName: { type: 'string' },
      customerPhone: { type: 'string' },
      deliveryAddress: { type: 'string' },
      deliveryDate: { type: 'string', format: 'date' },
      deliveryTime: { type: 'string' },
      quantity: { type: 'number' },
      calories: { type: 'number' },
      specialFeatures: { type: 'string' },
      orderStatus: { type: 'string', enum: ['PENDING', 'IN_DELIVERY', 'DELIVERED', 'FAILED'] },
      paymentStatus: { type: 'string', enum: ['PAID', 'UNPAID'] },
      paymentMethod: { type: 'string', enum: ['CARD', 'CASH'] },
      isPrepaid: { type: 'boolean' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  Customer: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      name: { type: 'string' },
      phone: { type: 'string' },
      address: { type: 'string' },
      calories: { type: 'number' },
      specialFeatures: { type: 'string' },
      autoOrdersEnabled: { type: 'boolean' },
      isActive: { type: 'boolean' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
}

/**
 * Common responses
 */
export const CommonResponses = {
  Ok: {
    description: 'Success',
    content: {
      'application/json': {
        schema: CommonSchemas.SuccessResponse,
      },
    },
  },

  Created: {
    description: 'Created',
    content: {
      'application/json': {
        schema: CommonSchemas.SuccessResponse,
      },
    },
  },

  BadRequest: {
    description: 'Bad Request',
    content: {
      'application/json': {
        schema: CommonSchemas.ValidationError,
      },
    },
  },

  Unauthorized: {
    description: 'Unauthorized',
    content: {
      'application/json': {
        schema: CommonSchemas.UnauthorizedError,
      },
    },
  },

  NotFound: {
    description: 'Not Found',
    content: {
      'application/json': {
        schema: CommonSchemas.NotFoundError,
      },
    },
  },

  ServerError: {
    description: 'Internal Server Error',
    content: {
      'application/json': {
        schema: CommonSchemas.ServerError,
      },
    },
  },
}
