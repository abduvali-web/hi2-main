/**
 * Order service - Handles all order-related business logic
 * Extracted from API routes for better separation of concerns
 */

import { db } from '@/lib/db'
import { BaseService, ServiceOptions, ServiceResult, PaginationOptions } from './base.service'
import { AppError, ErrorCode } from '@/lib/error-handler'
import { AuditEventType } from '@/lib/audit-logger'
import { logger } from '@/lib/logger'

export interface OrderFilters {
  successful?: boolean
  failed?: boolean
  pending?: boolean
  inDelivery?: boolean
  prepaid?: boolean
  unpaid?: boolean
  card?: boolean
  cash?: boolean
  calories1200?: boolean
  calories1600?: boolean
  calories2000?: boolean
  calories2500?: boolean
  calories3000?: boolean
  singleItem?: boolean
  multiItem?: boolean
}

export interface CreateOrderData {
  customerName: string
  customerPhone: string
  deliveryAddress: string
  deliveryTime?: string
  quantity?: number
  calories: number
  specialFeatures?: string
  paymentStatus?: 'PAID' | 'UNPAID'
  paymentMethod?: 'CARD' | 'CASH'
  isPrepaid?: boolean
  date?: string
  selectedClientId?: string
}

export interface OrderQueryOptions extends PaginationOptions {
  date?: string
  filters?: OrderFilters
  userRole?: string
}

export interface OrderWithCustomer {
  id: string
  orderNumber: number
  deliveryAddress: string
  deliveryDate: Date | null
  deliveryTime: string
  quantity: number
  calories: number
  specialFeatures: string | null
  paymentStatus: 'PAID' | 'UNPAID'
  paymentMethod: 'CARD' | 'CASH'
  isPrepaid: boolean
  orderStatus: 'PENDING' | 'IN_DELIVERY' | 'PAUSED' | 'DELIVERED' | 'FAILED'
  deliveredAt: Date | null
  createdAt: Date
  updatedAt: Date
  customer: {
    name: string
    phone: string
    orderPattern: string | null
  }
}

/**
 * Order service class extending base service functionality
 */
export class OrderService extends BaseService {
  constructor(options: ServiceOptions = {}) {
    super(options)
  }

  /**
   * Get orders with pagination and filtering
   */
  async getOrders(options: OrderQueryOptions): Promise<ServiceResult<OrderWithCustomer[]>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()

      const {
        page = 1,
        limit = 50,
        cursor,
        date,
        filters = {},
        userRole,
        orderBy = { createdAt: 'desc' }
      } = options

      // Build where clause based on user role and filters
      const where: any = this.buildWhereClause(userRole, date, filters)

      // Get total count for pagination
      const total = await db.order.count({ where })

      // Get orders with optimized query
      const orders = await db.order.findMany({
        where,
        select: {
          id: true,
          orderNumber: true,
          deliveryAddress: true,
          deliveryDate: true,
          deliveryTime: true,
          quantity: true,
          calories: true,
          specialFeatures: true,
          paymentStatus: true,
          paymentMethod: true,
          isPrepaid: true,
          orderStatus: true,
          deliveredAt: true,
          createdAt: true,
          updatedAt: true,
          customer: {
            select: {
              name: true,
              phone: true,
              orderPattern: true
            }
          }
        },
        orderBy,
        take: Math.min(100, Math.max(1, limit)),
        skip: cursor ? 1 : (page - 1) * limit,
        ...(cursor && { cursor: { id: cursor } })
      })

      // Apply client-side filters for complex filtering
      const filteredOrders = this.applyClientSideFilters(orders, filters, userRole)

      // Transform orders to match frontend format
      const transformedOrders = filteredOrders.map(order => this.transformOrderForFrontend(order))

      const hasMore = page * limit < total
      const nextCursor = orders.length === limit ? orders[orders.length - 1].id : null

      return {
        success: true,
        data: transformedOrders,
        metadata: this.createPaginationMetadata(total, page, limit, hasMore, nextCursor)
      }
    }, 'OrderService.getOrders')
  }

  /**
   * Create a new order
   */
  async createOrder(orderData: CreateOrderData): Promise<ServiceResult<OrderWithCustomer>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()
      this.validateOptions()

      const {
        customerName,
        customerPhone,
        deliveryAddress,
        deliveryTime = '12:00',
        quantity = 1,
        calories,
        specialFeatures = '',
        paymentStatus = 'UNPAID',
        paymentMethod = 'CASH',
        isPrepaid = false,
        date,
        selectedClientId
      } = orderData

      // Find or create customer
      const customer = await this.findOrCreateCustomer(
        selectedClientId,
        customerName,
        customerPhone,
        deliveryAddress,
        specialFeatures
      )

      // Get admin for order assignment
      const admin = await this.getAdminForOrder()

      // Get next order number
      const nextOrderNumber = await this.getNextOrderNumber()

      // Create new order
      const newOrder = await db.order.create({
        data: {
          orderNumber: nextOrderNumber,
          customerId: customer.id,
          adminId: admin.id,
          deliveryAddress,
          deliveryDate: date ? new Date(date) : null,
          deliveryTime,
          quantity,
          calories: parseInt(calories.toString()),
          specialFeatures,
          paymentStatus,
          paymentMethod,
          isPrepaid,
          orderStatus: 'PENDING'
        },
        include: {
          customer: {
            select: {
              name: true,
              phone: true
            }
          }
        }
      })

      // Log order creation
      await this.logOperation(
        AuditEventType.ORDER_CREATED,
        'order',
        newOrder.id,
        `Created order #${nextOrderNumber} for ${customerName}`,
        {},
        { orderNumber: nextOrderNumber, customer: customerName }
      )

      logger.info(`✅ Created manual order: ${customerName} (#${nextOrderNumber})`)

      return this.transformOrderForFrontend(newOrder)
    }, 'OrderService.createOrder')
  }

  /**
   * Update order status
   */
  async updateOrderStatus(
    orderId: string,
    status: 'PENDING' | 'IN_DELIVERY' | 'PAUSED' | 'DELIVERED' | 'FAILED'
  ): Promise<ServiceResult<OrderWithCustomer>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()

      const existingOrder = await db.order.findUnique({
        where: { id: orderId },
        include: {
          customer: {
            select: {
              name: true,
              phone: true
            }
          }
        }
      })

      if (!existingOrder) {
        throw new AppError(
          ErrorCode.NOT_FOUND,
          'Order not found',
          404
        )
      }

      const updatedOrder = await db.order.update({
        where: { id: orderId },
        data: {
          orderStatus: status,
          ...(status === 'DELIVERED' && { deliveredAt: new Date() })
        },
        include: {
          customer: {
            select: {
              name: true,
              phone: true
            }
          }
        }
      })

      await this.logOperation(
        AuditEventType.ORDER_UPDATED,
        'order',
        orderId,
        `Updated order status to ${status}`,
        { orderStatus: existingOrder.orderStatus },
        { orderStatus: status }
      )

      return this.transformOrderForFrontend(updatedOrder)
    }, 'OrderService.updateOrderStatus')
  }

  /**
   * Build where clause for database queries
   */
  private buildWhereClause(
    userRole?: string,
    date?: string,
    filters?: OrderFilters
  ): any {
    const where: any = {}

    // Role-based filtering
    if (userRole === 'COURIER') {
      where.orderStatus = { in: ['PENDING', 'IN_DELIVERY', 'PAUSED'] }
      const today = new Date().toISOString().split('T')[0]
      where.OR = [
        { deliveryDate: new Date(today) },
        { deliveryDate: null, createdAt: { gte: new Date(today) } }
      ]
    } else if (date) {
      const targetDate = new Date(date)
      where.OR = [
        { deliveryDate: targetDate },
        { deliveryDate: null, createdAt: { gte: targetDate, lt: new Date(targetDate.getTime() + 86400000) } }
      ]
    }

    return where
  }

  /**
   * Apply client-side filters for complex filtering
   */
  private applyClientSideFilters(
    orders: OrderWithCustomer[],
    filters: OrderFilters,
    userRole?: string
  ): OrderWithCustomer[] {
    if (userRole === 'COURIER' || Object.keys(filters).length === 0) {
      return orders
    }

    return orders.filter(order => {
      // Status filters
      if (filters.successful && order.orderStatus !== 'DELIVERED') return false
      if (filters.failed && order.orderStatus !== 'FAILED') return false
      if (filters.pending && order.orderStatus !== 'PENDING') return false
      if (filters.inDelivery && order.orderStatus !== 'IN_DELIVERY') return false

      // Payment filters
      if (filters.prepaid && !order.isPrepaid) return false
      if (filters.unpaid && order.paymentStatus !== 'UNPAID') return false
      if (filters.card && order.paymentMethod !== 'CARD') return false
      if (filters.cash && order.paymentMethod !== 'CASH') return false

      // Calories filters
      if (filters.calories1200 && order.calories !== 1200) return false
      if (filters.calories1600 && order.calories !== 1600) return false
      if (filters.calories2000 && order.calories !== 2000) return false
      if (filters.calories2500 && order.calories !== 2500) return false
      if (filters.calories3000 && order.calories !== 3000) return false

      // Quantity filters
      if (filters.singleItem && order.quantity !== 1) return false
      if (filters.multiItem && order.quantity === 1) return false

      return true
    })
  }

  /**
   * Transform order data for frontend consumption
   */
  private transformOrderForFrontend(order: any): OrderWithCustomer {
    return {
      ...order,
      customerName: order.customer?.name || 'Неизвестный клиент',
      customerPhone: order.customer?.phone || 'Нет телефона',
      customer: {
        name: order.customer?.name || 'Неизвестный клиент',
        phone: order.customer?.phone || 'Нет телефона'
      },
      deliveryDate: order.deliveryDate 
        ? new Date(order.deliveryDate).toISOString().split('T')[0] 
        : new Date(order.createdAt).toISOString().split('T')[0],
      isAutoOrder: true // All database orders are auto orders
    }
  }

  /**
   * Find or create customer for order
   */
  private async findOrCreateCustomer(
    selectedClientId?: string,
    customerName?: string,
    customerPhone?: string,
    deliveryAddress?: string,
    specialFeatures?: string
  ) {
    if (selectedClientId && selectedClientId !== "manual") {
      const customer = await db.customer.findUnique({
        where: { id: selectedClientId }
      })

      if (!customer) {
        throw new AppError(
          ErrorCode.CUSTOMER_NOT_FOUND,
          'Выбранный клиент не найден',
          404
        )
      }

      return customer
    }

    // Try to find customer by phone
    let customer = await db.customer.findUnique({
      where: { phone: customerPhone }
    })

    if (!customer) {
      // Create new customer
      customer = await db.customer.create({
        data: {
          name: customerName,
          phone: customerPhone,
          address: deliveryAddress,
          preferences: specialFeatures,
          orderPattern: 'daily'
        }
      })
    }

    return customer
  }

  /**
   * Get admin for order assignment
   */
  private async getAdminForOrder() {
    const admin = await db.admin.findFirst({
      where: { role: 'SUPER_ADMIN' }
    })

    if (!admin) {
      throw new AppError(
        ErrorCode.ADMIN_NOT_FOUND,
        'Не найден администратор для создания заказа',
        500
      )
    }

    return admin
  }

  /**
   * Get next order number
   */
  private async getNextOrderNumber(): Promise<number> {
    const lastOrder = await db.order.findFirst({
      orderBy: { orderNumber: 'desc' }
    })

    return lastOrder ? lastOrder.orderNumber + 1 : 1
  }
}

// Export singleton instance
export const orderService = new OrderService()