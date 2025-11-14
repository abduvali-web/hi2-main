import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyToken as verifyJWT, JWTPayload } from '@/lib/jwt'
import { handleError, ErrorResponses } from '@/lib/error-handler'
import { logAdminOperation, AuditEventType } from '@/lib/audit-logger'

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ErrorResponses.invalidToken()
    }
    
    const token = authHeader.substring(7)
    let payload: JWTPayload
    try {
      payload = verifyJWT(token)
    } catch (error) {
      return ErrorResponses.invalidToken()
    }

    // Get user from database
    const user = await db.admin.findUnique({
      where: { id: payload.id }
    })

    if (!user || !user.isActive) {
      return ErrorResponses.insufficientPermissions('User not found or inactive')
    }

    if (user.role !== 'SUPER_ADMIN' && user.role !== 'MIDDLE_ADMIN') {
      return ErrorResponses.insufficientPermissions('Insufficient permissions')
    }

    const { orderIds } = await request.json()

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return ErrorResponses.badRequest('Order IDs are required')
    }

    // Delete orders from database
    const deleteResult = await db.order.deleteMany({
      where: {
        id: {
          in: orderIds
        }
      }
    })

    const deletedCount = deleteResult.count

    // Audit log
    await logAdminOperation(
      request,
      AuditEventType.ORDERS_DELETED,
      user.id,
      user.role,
      `admin/orders/delete`,
      { orderIds, deletedCount }
    )

    return NextResponse.json({
      message: 'Orders deleted successfully',
      deletedCount
    })

  } catch (error) {
    return handleError(error, request)
  }
}