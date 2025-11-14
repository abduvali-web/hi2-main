import { NextRequest, NextResponse } from 'next/server'
import { orderService } from '@/services'
import { verifyToken as verifyJWT, JWTPayload } from '@/lib/jwt'
import { hasDispatched, markDispatched } from '@/lib/event-dispatch'
import { dispatchGA4Purchase, dispatchMetaPurchase } from '@/lib/server-analytics'
import { handleError, ErrorResponses, createSuccessResponse, AppError, ErrorCode } from '@/lib/error-handler'
import { CreateOrderSchema, validateRequest } from '@/lib/validation'
import { logDataOperation, AuditEventType } from '@/lib/audit-logger'
import { logger } from '@/lib/logger'

// Define filter type for orders
interface OrderFilters {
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
  [key: string]: boolean | undefined
}

// Verify JWT token
function verifyToken(request: NextRequest): JWTPayload | null {
  const authHeader = request.headers.get('authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }
  
  const token = authHeader.substring(7)
  try {
    return verifyJWT(token)
  } catch {
    return null
  }
}

/**
 * GET /api/orders - Fetch orders with pagination and filtering
 * Supports cursor-based pagination for better performance with large datasets
 */
export async function GET(request: NextRequest) {
  try {
    const user = verifyToken(request)
    
    if (!user) {
      return ErrorResponses.invalidToken()
    }
    
    if (user.role !== 'MIDDLE_ADMIN' && user.role !== 'SUPER_ADMIN' && user.role !== 'COURIER') {
      return ErrorResponses.insufficientPermissions()
    }

    // Get query parameters with validation
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')
    const filtersParam = searchParams.get('filters')
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50')))
    const cursor = searchParams.get('cursor')
    
    let filters: OrderFilters = {}
    
    if (filtersParam) {
      try {
        filters = JSON.parse(filtersParam) as OrderFilters
      } catch (error) {
        return ErrorResponses.invalidInput('Неверный формат фильтров')
      }
    }

    // Use service layer for business logic
    const result = await orderService.getOrders({
      page,
      limit,
      cursor,
      date,
      filters,
      userRole: user.role
    })

    if (!result.success) {
      return ErrorResponses.internalError(result.error || 'Failed to fetch orders')
    }

    return createSuccessResponse(result.data)

  } catch (error) {
    return handleError(error, request, {
      resource: 'orders',
      action: 'list',
      userId: verifyToken(request)?.id,
      userRole: verifyToken(request)?.role
    })
  }
}

export async function POST(request: NextRequest) {
  const user = verifyToken(request)
  
  try {
    if (!user) {
      return ErrorResponses.invalidToken()
    }
    
    if (user.role !== 'MIDDLE_ADMIN' && user.role !== 'SUPER_ADMIN' && user.role !== 'COURIER') {
      return ErrorResponses.insufficientPermissions()
    }

    // Parse and validate request body
    const body = await request.json().catch(() => {
      throw new AppError(ErrorCode.INVALID_INPUT, 'Invalid JSON in request body', 400)
    })
    
    // Validate with schema
    const validation = validateRequest(CreateOrderSchema, body)
    if (!validation.success) {
      return ErrorResponses.validation(validation.error, validation.details)
    }
    
    const {
      customerName,
      customerPhone,
      deliveryAddress,
      deliveryTime,
      quantity,
      calories,
      specialFeatures,
      paymentStatus,
      paymentMethod,
      isPrepaid,
      date,
      selectedClientId
    } = validation.data

    // Find or create customer
    let customer
    if (selectedClientId && selectedClientId !== "manual") {
      customer = await db.customer.findUnique({
        where: { id: selectedClientId }
      })
      
      if (!customer) {
        throw new AppError(
          ErrorCode.CUSTOMER_NOT_FOUND,
          'Выбранный клиент не найден',
          404
        )
      }
    } else {
      // Try to find customer by phone
      customer = await db.customer.findUnique({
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
    }

    // Get admin for the order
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

    // Get the highest order number
    const lastOrder = await db.order.findFirst({
      orderBy: { orderNumber: 'desc' }
    })
    const nextOrderNumber = lastOrder ? lastOrder.orderNumber + 1 : 1

    // Create new order in database
    const newOrder = await db.order.create({
      data: {
        orderNumber: nextOrderNumber,
        customerId: customer.id,
        adminId: admin.id,
        deliveryAddress,
        deliveryDate: date ? new Date(date) : null,
        deliveryTime: deliveryTime || '12:00',
        quantity: quantity || 1,
        calories: parseInt(calories.toString()),
        specialFeatures: specialFeatures || '',
        paymentStatus: paymentStatus || 'UNPAID',
        paymentMethod: paymentMethod || 'CASH',
        isPrepaid: isPrepaid || false,
        orderStatus: 'PENDING',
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

    // Transform to match frontend format
    const transformedOrder = {
      ...newOrder,
      customerName: newOrder.customer?.name || customerName,
      customerPhone: newOrder.customer?.phone || customerPhone,
      deliveryDate: date || new Date(newOrder.createdAt).toISOString().split('T')[0],
      isAutoOrder: false
    }

        logger.info(`✅ Created manual order: ${transformedOrder.customerName} (#${nextOrderNumber})`)
    
    // Log order creation
    await logDataOperation(
      request,
      AuditEventType.ORDER_CREATED,
      user.id,
      user.role,
      'order',
      newOrder.id,
      { orderNumber: nextOrderNumber, customer: customerName }
    )

    // Todo #4: If order is already PAID at creation time, dispatch purchase events idempotently.
    try {
      if (newOrder.paymentStatus === 'PAID') {
        void (async () => {
          try {
            const eventName = 'order_paid'
            const already = await hasDispatched(newOrder.id, eventName)
            if (!already) {
              const value = 0
              await Promise.allSettled([
                dispatchGA4Purchase({
                  client_id: null,
                  transaction_id: newOrder.id,
                  currency: 'UZS',
                  value,
                  items: [],
                  coupon: null,
                  tax: null,
                  shipping: null,
                  locale: null,
                  region: null,
                  utm: null,
                }),
                dispatchMetaPurchase({
                  event_id: newOrder.id,
                  currency: 'UZS',
                  value,
                  contents: [],
                }),
              ])
              await markDispatched(newOrder.id, eventName)
            }
          } catch (err) {
            console.warn('analytics_dispatch_failed', { orderId: newOrder.id, error: (err as Error).message })
          }
        })()
      }
    } catch (err) {
      console.warn('analytics_dispatch_setup_error', { orderId: newOrder.id, error: (err as Error).message })
    }

    return createSuccessResponse(
      { order: transformedOrder },
      'Заказ успешно создан',
      201
    )

  } catch (error) {
    return handleError(error, request, {
      resource: 'orders',
      action: 'create',
      userId: user?.id,
      userRole: user?.role
    })
  }
}