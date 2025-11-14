import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyToken as verifyJWT, JWTPayload } from '@/lib/jwt'
import { handleError, ErrorResponses, createSuccessResponse } from '@/lib/error-handler'
import { logAdminOperation, AuditEventType } from '@/lib/audit-logger'
import { z } from 'zod'

// DELETE admin
export async function DELETE(
  request: NextRequest,
  { params }: { params: { adminId: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ErrorResponses.invalidToken()
    }
    
    const token = authHeader.substring(7)
    let user: JWTPayload
    try {
      user = verifyJWT(token)
    } catch {
      return ErrorResponses.invalidToken()
    }
    
    if (user.role !== 'SUPER_ADMIN') {
      return ErrorResponses.insufficientPermissions('Только суперадминистраторы могут удалять администраторов')
    }

    const { adminId } = params
    const idSchema = z.string().uuid()
    const validation = idSchema.safeParse(adminId)
    
    if (!validation.success) {
      return ErrorResponses.badRequest('Invalid admin ID format')
    }

    // Check if admin exists and is middle admin
    const admin = await db.admin.findUnique({
      where: { id: adminId }
    })

    if (!admin) {
      return ErrorResponses.notFound('Администратор')
    }
    
    if (admin.role !== 'MIDDLE_ADMIN') {
      return ErrorResponses.badRequest('Only middle admins can be deleted')
    }

    // Delete admin
    await db.admin.delete({
      where: { id: adminId }
    })

    // Audit log
    await logAdminOperation(
      request,
      AuditEventType.ADMIN_DELETED,
      user.id,
      user.role,
      `admin/${adminId}`,
      { deletedAdminName: admin.name, deletedAdminEmail: admin.email }
    )

    return createSuccessResponse({ success: true }, 'Администратор успешно удален')
  } catch (error) {
    return handleError(error, request)
  }
}