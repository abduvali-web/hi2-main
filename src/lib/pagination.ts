/**
 * Cursor-based pagination utilities for efficient data loading
 */

export interface PaginationOptions {
  cursor?: string
  limit?: number
  direction?: 'forward' | 'backward'
}

export interface PaginationResult<T> {
  data: T[]
  pagination: {
    hasNextPage: boolean
    hasPreviousPage: boolean
    startCursor?: string
    endCursor?: string
    totalCount?: number
  }
}

export interface CursorInfo {
  id: string
  createdAt: Date
}

/**
 * Create a cursor from an entity
 */
export function createCursor(entity: CursorInfo): string {
  return Buffer.from(JSON.stringify({
    id: entity.id,
    createdAt: entity.createdAt.toISOString(),
  })).toString('base64')
}

/**
 * Parse a cursor string
 */
export function parseCursor(cursor: string): CursorInfo | null {
  try {
    const decoded = Buffer.from(cursor, 'base64').toString('utf-8')
    const parsed = JSON.parse(decoded)
    return {
      id: parsed.id,
      createdAt: new Date(parsed.createdAt),
    }
  } catch (error) {
    return null
  }
}

/**
 * Build Prisma query options for cursor-based pagination
 */
export function buildCursorQuery(options: PaginationOptions = {}) {
  const {
    cursor,
    limit = 20,
    direction = 'forward',
  } = options

  const queryOptions: any = {
    take: limit + 1, // Take one extra to determine if there's a next page
    orderBy: [
      { createdAt: direction === 'forward' ? 'desc' : 'asc' },
      { id: direction === 'forward' ? 'desc' : 'asc' },
    ],
  }

  if (cursor) {
    const cursorInfo = parseCursor(cursor)
    if (cursorInfo) {
      queryOptions.cursor = {
        id_createdAt: {
          id: cursorInfo.id,
          createdAt: cursorInfo.createdAt,
        },
      }
    }
  }

  return queryOptions
}

/**
 * Process paginated results and build pagination metadata
 */
export function processPaginatedResults<T extends CursorInfo>(
  results: T[],
  options: PaginationOptions = {}
): PaginationResult<T> {
  const { limit = 20, direction = 'forward' } = options
  const hasMore = results.length > limit
  const data = hasMore ? results.slice(0, -1) : results

  const pagination = {
    hasNextPage: direction === 'forward' ? hasMore : false,
    hasPreviousPage: direction === 'backward' ? hasMore : false,
  }

  if (data.length > 0) {
    if (direction === 'forward') {
      pagination.startCursor = createCursor(data[0])
      pagination.endCursor = createCursor(data[data.length - 1])
    } else {
      pagination.startCursor = createCursor(data[data.length - 1])
      pagination.endCursor = createCursor(data[0])
    }
  }

  return {
    data,
    pagination,
  }
}

/**
 * Create a composite cursor for complex sorting
 */
export function createCompositeCursor(fields: Record<string, any>): string {
  return Buffer.from(JSON.stringify(fields)).toString('base64')
}

/**
 * Parse a composite cursor
 */
export function parseCompositeCursor(cursor: string): Record<string, any> | null {
  try {
    const decoded = Buffer.from(cursor, 'base64').toString('utf-8')
    return JSON.parse(decoded)
  } catch (error) {
    return null
  }
}

/**
 * Build Prisma query options for complex cursor-based pagination
 */
export function buildComplexCursorQuery(
  orderBy: Array<Record<string, 'asc' | 'desc'>>,
  options: PaginationOptions = {}
) {
  const {
    cursor,
    limit = 20,
    direction = 'forward',
  } = options

  const queryOptions: any = {
    take: limit + 1,
    orderBy: orderBy.map(order => ({
      ...order,
      // Reverse order for backward pagination
      ...(direction === 'backward' && 
        Object.fromEntries(
          Object.entries(order).map(([key]) => [key, order[key] === 'asc' ? 'desc' : 'asc'])
        )
      ),
    })),
  }

  if (cursor) {
    const cursorInfo = parseCompositeCursor(cursor)
    if (cursorInfo) {
      queryOptions.cursor = cursorInfo
    }
  }

  return queryOptions
}

/**
 * Process results for complex cursor pagination
 */
export function processComplexPaginatedResults<T>(
  results: T[],
  orderBy: Array<Record<string, 'asc' | 'desc'>>,
  options: PaginationOptions = {}
): PaginationResult<T> {
  const { limit = 20, direction = 'backward' } = options
  const hasMore = results.length > limit
  let data = hasMore ? results.slice(0, -1) : results

  // Reverse results for backward pagination
  if (direction === 'backward') {
    data = data.reverse()
  }

  const pagination = {
    hasNextPage: direction === 'forward' ? hasMore : false,
    hasPreviousPage: direction === 'backward' ? hasMore : false,
  }

  // Note: For complex cursors, you'll need to implement cursor creation
  // based on your specific entity structure and ordering

  return {
    data,
    pagination,
  }
}

/**
 * Offset-based pagination fallback (for small datasets)
 */
export interface OffsetPaginationOptions {
  page?: number
  limit?: number
}

export interface OffsetPaginationResult<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
}

/**
 * Build Prisma query options for offset-based pagination
 */
export function buildOffsetQuery(options: OffsetPaginationOptions = {}) {
  const { page = 1, limit = 20 } = options
  const skip = (page - 1) * limit

  return {
    skip,
    take: limit,
  }
}

/**
 * Process offset-based pagination results
 */
export function processOffsetPaginatedResults<T>(
  data: T[],
  total: number,
  options: OffsetPaginationOptions = {}
): OffsetPaginationResult<T> {
  const { page = 1, limit = 20 } = options
  const totalPages = Math.ceil(total / limit)

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  }
}

/**
 * Choose pagination strategy based on dataset size
 */
export function choosePaginationStrategy(totalCount: number) {
  // Use cursor-based pagination for large datasets
  if (totalCount > 1000) {
    return 'cursor'
  }
  
  // Use offset-based pagination for smaller datasets
  return 'offset'
}

/**
 * Validate pagination parameters
 */
export function validatePaginationParams(
  options: PaginationOptions | OffsetPaginationOptions
): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if ('limit' in options && options.limit) {
    if (options.limit < 1) {
      errors.push('Limit must be greater than 0')
    }
    if (options.limit > 100) {
      errors.push('Limit cannot exceed 100')
    }
  }

  if ('page' in options && options.page) {
    if (options.page < 1) {
      errors.push('Page must be greater than 0')
    }
  }

  if ('cursor' in options && options.cursor) {
    if (!parseCursor(options.cursor)) {
      errors.push('Invalid cursor format')
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Default pagination options
 */
export const DEFAULT_PAGINATION_OPTIONS = {
  limit: 20,
  maxLimit: 100,
  defaultLimit: 20,
} as const