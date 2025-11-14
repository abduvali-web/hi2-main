import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Database configuration with connection pooling and optimization
const dbConfig = {
  // Connection pooling for better performance
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  // Enable query logging in development
  log: process.env.NODE_ENV === 'development'
    ? [
        { level: 'query', emit: 'event' },
        { level: 'info', emit: 'event' },
        { level: 'warn', emit: 'event' },
        { level: 'error', emit: 'event' },
      ]
    : process.env.NODE_ENV === 'test'
    ? ['warn', 'error']
    : [],
  // Connection timeout settings
  __internal: {
    engine: {
      // Connection timeout in seconds
      connectionTimeout: 10,
      // Query timeout in seconds
      queryTimeout: 30,
      // Enable binary cache for better performance
      binaryTargets: ['native', 'linux-musl'],
    },
  },
}

export const db = globalForPrisma.prisma ?? new PrismaClient(dbConfig)

if (process.env.NODE_ENV === 'development') {
  // Attach query logger with performance monitoring
  db.$on('query', (e) => {
    const duration = e.duration
    const query = e.query
    
    // Log slow queries (over 100ms)
    if (duration > 100) {
      console.warn(`[SLOW QUERY] ${query} | Duration: ${duration}ms`)
    } else {
      console.log(`[PRISMA QUERY] ${query} | Duration: ${duration}ms`)
    }
    
    // Track query performance metrics
    if (process.env.ENABLE_QUERY_METRICS === 'true') {
      trackQueryMetrics(query, duration)
    }
  })

  // Log connection events
  db.$on('info', (e) => {
    console.log(`[PRISMA INFO] ${e.message}`)
  })

  db.$on('warn', (e) => {
    console.warn(`[PRISMA WARN] ${e.message}`)
  })

  db.$on('error', (e) => {
    console.error(`[PRISMA ERROR] ${e.message}`)
  })
}

// Query performance tracking
const queryMetrics = new Map<string, { count: number; totalDuration: number; maxDuration: number }>()

function trackQueryMetrics(query: string, duration: number) {
  const normalizedQuery = query.replace(/\s+/g, ' ').trim()
  const existing = queryMetrics.get(normalizedQuery) || { count: 0, totalDuration: 0, maxDuration: 0 }
  
  queryMetrics.set(normalizedQuery, {
    count: existing.count + 1,
    totalDuration: existing.totalDuration + duration,
    maxDuration: Math.max(existing.maxDuration, duration),
  })
}

// Export query metrics for monitoring
export function getQueryMetrics() {
  const metrics: Array<{
    query: string
    count: number
    avgDuration: number
    maxDuration: number
    totalDuration: number
  }> = []
  
  for (const [query, data] of queryMetrics.entries()) {
    metrics.push({
      query,
      count: data.count,
      avgDuration: data.totalDuration / data.count,
      maxDuration: data.maxDuration,
      totalDuration: data.totalDuration,
    })
  }
  
  return metrics.sort((a, b) => b.totalDuration - a.totalDuration)
}

// Health check function for database
export async function checkDatabaseHealth() {
  try {
    await db.$queryRaw`SELECT 1`
    return { status: 'healthy', timestamp: new Date().toISOString() }
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }
  }
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await db.$disconnect()
})

process.on('SIGINT', async () => {
  await db.$disconnect()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  await db.$disconnect()
  process.exit(0)
})

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db
}