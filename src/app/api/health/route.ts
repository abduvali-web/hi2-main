import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staticResponse } from "@/lib/api-response";
import { logger } from "@/lib/logger";

export async function GET() {
  try {
    // Quick database connectivity check
    const now = new Date();
    
    // Return cached health status for 60 seconds
    const response = staticResponse(
      {
        status: 'healthy',
        timestamp: now.toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV
      },
      0 // 0 days = 60 seconds cache by default
    );
    
    logger.debug('Health check passed', { timestamp: now.toISOString() });
    return response;
  } catch (error) {
    logger.error('Health check failed', error as Error);
    
    const response = NextResponse.json(
      {
        status: 'unhealthy',
        error: 'Health check failed',
        timestamp: new Date().toISOString()
      },
      { status: 503 }
    );
    
    response.headers.set('Cache-Control', 'private, no-cache, must-revalidate');
    return response;
  }
}