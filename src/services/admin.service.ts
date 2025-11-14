/**
 * Admin service - Handles all admin-related business logic
 * Extracted from API routes for better separation of concerns
 */

import { db } from '@/lib/db'
import { BaseService, ServiceOptions, ServiceResult, PaginationOptions } from './base.service'
import { AppError, ErrorCode } from '@/lib/error-handler'
import { AuditEventType } from '@/lib/audit-logger'
import { logger } from '@/lib/logger'
import bcrypt from 'bcryptjs'

export interface CreateAdminData {
  name: string
  email: string
  password: string
  role?: 'SUPER_ADMIN' | 'MIDDLE_ADMIN' | 'LOW_ADMIN' | 'COURIER'
  createdBy?: string
}

export interface UpdateAdminData {
  name?: string
  email?: string
  password?: string
  isActive?: boolean
}

export interface AdminQueryOptions extends PaginationOptions {
  role?: 'SUPER_ADMIN' | 'MIDDLE_ADMIN' | 'LOW_ADMIN' | 'COURIER'
  isActive?: boolean
  createdBy?: string
}

export interface AdminWithPassword {
  id: string
  email: string
  name: string
  role: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  password?: string
}

/**
 * Admin service class extending base service functionality
 */
export class AdminService extends BaseService {
  constructor(options: ServiceOptions = {}) {
    super(options)
  }

  /**
   * Get admins with pagination and filtering
   */
  async getAdmins(options: AdminQueryOptions = {}): Promise<ServiceResult<AdminWithPassword[]>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()

      const {
        page = 1,
        limit = 50,
        cursor,
        role,
        isActive,
        createdBy,
        orderBy = { createdAt: 'desc' }
      } = options

      // Build where clause
      const where: any = {}
      if (role) where.role = role
      if (isActive !== undefined) where.isActive = isActive
      if (createdBy) where.createdBy = createdBy

      // Get total count for pagination
      const total = await db.admin.count({ where })

      // Get admins with optimized query
      const admins = await db.admin.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true
        },
        orderBy,
        take: Math.min(100, Math.max(1, limit)),
        skip: cursor ? 1 : (page - 1) * limit,
        ...(cursor && { cursor: { id: cursor } })
      })

      const hasMore = page * limit < total
      const nextCursor = admins.length === limit ? admins[admins.length - 1].id : null

      return {
        success: true,
        data: admins,
        metadata: this.createPaginationMetadata(total, page, limit, hasMore, nextCursor)
      }
    }, 'AdminService.getAdmins')
  }

  /**
   * Get admin by ID
   */
  async getAdminById(adminId: string): Promise<ServiceResult<AdminWithPassword>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()

      const admin = await db.admin.findUnique({
        where: { id: adminId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true
        }
      })

      if (!admin) {
        throw new AppError(
          ErrorCode.NOT_FOUND,
          'Admin not found',
          404
        )
      }

      return admin
    }, 'AdminService.getAdminById')
  }

  /**
   * Create a new admin
   */
  async createAdmin(adminData: CreateAdminData): Promise<ServiceResult<AdminWithPassword>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()
      this.validateOptions()

      const {
        name,
        email,
        password,
        role = 'LOW_ADMIN',
        createdBy
      } = adminData

      // Check if email already exists
      const existingAdmin = await db.admin.findUnique({
        where: { email }
      })

      if (existingAdmin) {
        throw new AppError(
          ErrorCode.DUPLICATE_ENTRY,
          'Admin with this email already exists',
          409
        )
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10)

      // Create new admin
      const newAdmin = await db.admin.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role,
          isActive: true,
          createdBy: createdBy || this.options.userId
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true
        }
      })

      await this.logOperation(
        AuditEventType.ADMIN_CREATED,
        'admin',
        newAdmin.id,
        `Created admin: ${name} (${email})`,
        {},
        { name, email, role }
      )

      logger.info(`✅ Created admin: ${name} (${email})`)

      return newAdmin
    }, 'AdminService.createAdmin')
  }

  /**
   * Update admin
   */
  async updateAdmin(
    adminId: string,
    updateData: UpdateAdminData
  ): Promise<ServiceResult<AdminWithPassword>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()

      const existingAdmin = await db.admin.findUnique({
        where: { id: adminId }
      })

      if (!existingAdmin) {
        throw new AppError(
          ErrorCode.NOT_FOUND,
          'Admin not found',
          404
        )
      }

      const {
        name,
        email,
        password,
        isActive
      } = updateData

      // Build update data
      const data: any = {}
      if (name !== undefined) data.name = name
      if (isActive !== undefined) data.isActive = isActive
      if (password) {
        data.password = await bcrypt.hash(password, 10)
      }

      // Check email uniqueness if being updated
      if (email && email !== existingAdmin.email) {
        const emailExists = await db.admin.findUnique({
          where: { email, id: { not: adminId } }
        })

        if (emailExists) {
          throw new AppError(
            ErrorCode.DUPLICATE_ENTRY,
            'Admin with this email already exists',
            409
          )
        }

        data.email = email
      }

      const updatedAdmin = await db.admin.update({
        where: { id: adminId },
        data,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true
        }
      })

      await this.logOperation(
        AuditEventType.ADMIN_UPDATED,
        'admin',
        adminId,
        `Updated admin: ${name || existingAdmin.name}`,
        { 
          name: existingAdmin.name,
          email: existingAdmin.email,
          isActive: existingAdmin.isActive
        },
        { name, email, isActive }
      )

      logger.info(`✅ Updated admin: ${name || existingAdmin.name}`)

      return updatedAdmin
    }, 'AdminService.updateAdmin')
  }

  /**
   * Toggle admin status
   */
  async toggleAdminStatus(adminId: string): Promise<ServiceResult<AdminWithPassword>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()

      const existingAdmin = await db.admin.findUnique({
        where: { id: adminId }
      })

      if (!existingAdmin) {
        throw new AppError(
          ErrorCode.NOT_FOUND,
          'Admin not found',
          404
        )
      }

      const updatedAdmin = await db.admin.update({
        where: { id: adminId },
        data: { isActive: !existingAdmin.isActive },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true
        }
      })

      await this.logOperation(
        AuditEventType.ADMIN_UPDATED,
        'admin',
        adminId,
        `Toggled admin status: ${existingAdmin.name} to ${!existingAdmin.isActive}`,
        { isActive: existingAdmin.isActive },
        { isActive: !existingAdmin.isActive }
      )

      logger.info(`✅ Toggled admin status: ${existingAdmin.name} to ${!existingAdmin.isActive}`)

      return updatedAdmin
    }, 'AdminService.toggleAdminStatus')
  }

  /**
   * Delete admin
   */
  async deleteAdmin(adminId: string): Promise<ServiceResult<void>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()

      const existingAdmin = await db.admin.findUnique({
        where: { id: adminId }
      })

      if (!existingAdmin) {
        throw new AppError(
          ErrorCode.NOT_FOUND,
          'Admin not found',
          404
        )
      }

      await db.admin.delete({
        where: { id: adminId }
      })

      await this.logOperation(
        AuditEventType.ADMIN_DELETED,
        'admin',
        adminId,
        `Deleted admin: ${existingAdmin.name}`,
        { 
          name: existingAdmin.name,
          email: existingAdmin.email,
          role: existingAdmin.role
        }
      )

      logger.info(`✅ Deleted admin: ${existingAdmin.name}`)

      return
    }, 'AdminService.deleteAdmin')
  }

  /**
   * Get admin password (for super admin viewing)
   */
  async getAdminPassword(adminId: string): Promise<ServiceResult<{ password: string }>> {
    return this.executeDbOperation(async () => {
      await this.checkDatabaseHealth()

      const admin = await db.admin.findUnique({
        where: { id: adminId },
        select: {
          id: true,
          email: true,
          name: true,
          password: true
        }
      })

      if (!admin) {
        throw new AppError(
          ErrorCode.NOT_FOUND,
          'Admin not found',
          404
        )
      }

      await this.logOperation(
        AuditEventType.ADMIN_VIEWED,
        'admin',
        adminId,
        `Viewed admin password: ${admin.name}`,
        {},
        { adminId: admin.id }
      )

      return { password: admin.password }
    }, 'AdminService.getAdminPassword')
  }

  /**
   * Get middle admins
   */
  async getMiddleAdmins(): Promise<ServiceResult<AdminWithPassword[]>> {
    return this.getAdmins({ role: 'MIDDLE_ADMIN' })
  }

  /**
   * Get low admins
   */
  async getLowAdmins(): Promise<ServiceResult<AdminWithPassword[]>> {
    return this.getAdmins({ role: 'LOW_ADMIN' })
  }

  /**
   * Get couriers
   */
  async getCouriers(): Promise<ServiceResult<AdminWithPassword[]>> {
    return this.getAdmins({ role: 'COURIER' })
  }
}

// Export singleton instances
export const adminService = new AdminService()
export const middleAdminService = new AdminService()
export const lowAdminService = new AdminService()
export const courierService = new AdminService()