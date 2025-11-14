import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyToken as verifyJWT } from '@/lib/jwt'
import { ErrorResponses } from '@/lib/error-handler'
import { logAdminOperation, AuditEventType } from '@/lib/audit-logger'
import { z } from 'zod'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ErrorResponses.invalidToken()
    }
    
    const token = authHeader.substring(7)
    let user
    try {
      user = verifyJWT(token)
    } catch {
      return ErrorResponses.invalidToken()
    }

    if (user.role !== 'MIDDLE_ADMIN' && user.role !== 'SUPER_ADMIN') {
      return ErrorResponses.insufficientPermissions('Доступ запрещен')
    }

    const clientId = params.id
    const idSchema = z.string().uuid()
    const validation = idSchema.safeParse(clientId)
    
    if (!validation.success) {
      return ErrorResponses.badRequest('Invalid client ID format')
    }

    const deleted = await db.customer.delete({
      where: { id: clientId }
    })

    // Audit log
    await logAdminOperation(
      request,
      AuditEventType.CLIENT_DELETED,
      user.id,
      user.role,
      `clients/${clientId}`,
      { clientName: deleted.name, clientPhone: deleted.phone }
    )

    return NextResponse.json({
      message: 'Клиент успешно удален',
      client: {
        id: deleted.id,
        name: deleted.name,
        phone: deleted.phone
      }
    })

  } catch (error: any) {
    if (error?.code === 'P2025') {
      return ErrorResponses.notFound('Клиент')
    }
    return ErrorResponses.internalServerError()
  }
}