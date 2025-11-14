/**
 * Services index - Centralized export of all service classes
 * Provides a single import point for all business logic services
 */

export { BaseService, type ServiceOptions, type ServiceResult, type PaginationOptions } from './base.service'
export { 
  OrderService, 
  type OrderFilters, 
  type CreateOrderData, 
  type OrderQueryOptions, 
  type OrderWithCustomer,
  orderService 
} from './order.service'
export { 
  AdminService, 
  type CreateAdminData, 
  type UpdateAdminData, 
  type AdminQueryOptions, 
  type AdminWithPassword,
  adminService,
  middleAdminService,
  lowAdminService,
  courierService 
} from './admin.service'

/**
 * Service factory for creating service instances with proper context
 */
export class ServiceFactory {
  /**
   * Create order service with user context
   */
  static createOrderService(userId?: string, userRole?: string): OrderService {
    return new OrderService({ userId, userRole })
  }

  /**
   * Create admin service with user context
   */
  static createAdminService(userId?: string, userRole?: string): AdminService {
    return new AdminService({ userId, userRole })
  }

  /**
   * Create service instance with request context
   */
  static createServiceWithContext<T extends BaseService>(
    ServiceClass: new (options: ServiceOptions) => T,
    request: Request
  ): T {
    const userId = this.extractUserIdFromRequest(request)
    const userRole = this.extractUserRoleFromRequest(request)
    
    return new ServiceClass({ userId, userRole })
  }

  /**
   * Extract user ID from request headers
   */
  private static extractUserIdFromRequest(request: Request): string | undefined {
    // This would integrate with existing JWT verification logic
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return undefined
    }

    const token = authHeader.substring(7)
    try {
      // Import JWT verification function
      const { verifyToken } = require('@/lib/jwt')
      const payload = verifyToken(token)
      return payload?.id
    } catch {
      return undefined
    }
  }

  /**
   * Extract user role from request headers
   */
  private static extractUserRoleFromRequest(request: Request): string | undefined {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return undefined
    }

    const token = authHeader.substring(7)
    try {
      const { verifyToken } = require('@/lib/jwt')
      const payload = verifyToken(token)
      return payload?.role
    } catch {
      return undefined
    }
  }
}

// Re-export service instances for backward compatibility
export { orderService, adminService, middleAdminService, lowAdminService, courierService }