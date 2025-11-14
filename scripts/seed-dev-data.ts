/**
 * Development database seed script
 * Creates initial test data for development environment
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

/**
 * Create test users with hashed passwords
 */
async function createTestUsers() {
  const users = [
    {
      email: 'super@admin.com',
      password: 'admin123',
      name: 'Супер Администратор',
      role: 'SUPER_ADMIN',
      isActive: true
    },
    {
      email: 'middle@admin.com',
      password: 'admin123',
      name: 'Средний Администратор',
      role: 'MIDDLE_ADMIN',
      isActive: true,
      createdBy: 'super-admin-id'
    },
    {
      email: 'low@admin.com',
      password: 'admin123',
      name: 'Низкий Администратор',
      role: 'LOW_ADMIN',
      isActive: true,
      createdBy: 'middle-admin-id'
    },
    {
      email: 'courier@test.com',
      password: 'admin123',
      name: 'Тестовый Курьер',
      role: 'COURIER',
      isActive: true,
      createdBy: 'low-admin-id'
    }
  ]

  for (const user of users) {
    const hashedPassword = await bcrypt.hash(user.password, 10)
    
    await prisma.admin.create({
      data: {
        ...user,
        password: hashedPassword
      }
    })
    
    console.log(`✅ Created user: ${user.name} (${user.email})`)
  }
}

/**
 * Create test customers
 */
async function createTestCustomers() {
  const customers = [
    {
      name: 'Иван Петров',
      phone: '+9989001234567',
      address: 'ул. Ташкент, дом 123, кв. 45',
      preferences: '{"specialDiet": "no pork"}',
      orderPattern: 'daily',
      isActive: true
    },
    {
      name: 'Мария Иванова',
      phone: '+9989007654321',
      address: 'ул. Бунёдкорная, дом 456, кв. 78',
      preferences: '{"specialDiet": "vegetarian"}',
      orderPattern: 'every_other_day',
      isActive: true
    },
    {
      name: 'Алексей Смирнов',
      phone: '+9989002345678',
      address: 'ул. Ленина, дом 789, кв. 12',
      preferences: '{"specialDiet": "gluten-free"}',
      orderPattern: 'every_other_day_odd',
      isActive: true
    }
  ]

  for (const customer of customers) {
    await prisma.customer.create({
      data: customer
    })
    
    console.log(`✅ Created customer: ${customer.name} (${customer.phone})`)
  }
}

/**
 * Create test orders
 */
async function createTestOrders() {
  const orders = [
    {
      orderNumber: 1001,
      deliveryAddress: 'ул. Ташкент, дом 123, кв. 45',
      deliveryTime: 'morning',
      quantity: 1,
      calories: 2000,
      specialFeatures: 'extra sauce',
      paymentStatus: 'UNPAID',
      paymentMethod: 'CASH',
      isPrepaid: false,
      orderStatus: 'DELIVERED',
      deliveredAt: new Date('2024-01-15T10:00:00Z')
    },
    {
      orderNumber: 1002,
      deliveryAddress: 'ул. Бунёдкорная, дом 456, кв. 78',
      deliveryTime: 'afternoon',
      quantity: 2,
      calories: 1600,
      specialFeatures: 'no onions',
      paymentStatus: 'PAID',
      paymentMethod: 'CARD',
      isPrepaid: true,
      orderStatus: 'PENDING',
      deliveredAt: null
    },
    {
      orderNumber: 1003,
      deliveryAddress: 'ул. Навои, дом 234, кв. 67',
      deliveryTime: 'evening',
      quantity: 1,
      calories: 1200,
      specialFeatures: 'extra napkins',
      paymentStatus: 'UNPAID',
      paymentMethod: 'CASH',
      isPrepaid: false,
      orderStatus: 'PENDING',
      deliveredAt: null
    }
  ]

  // Get users for order assignment
  const superAdmin = await prisma.admin.findFirst({
    where: { role: 'SUPER_ADMIN' }
  })
  const middleAdmin = await prisma.admin.findFirst({
    where: { role: 'MIDDLE_ADMIN' }
  })
  const lowAdmin = await prisma.admin.findFirst({
    where: { role: 'LOW_ADMIN' }
  })
  const courier = await prisma.admin.findFirst({
    where: { role: 'COURIER' }
  })

  for (const order of orders) {
    const admin = order.orderNumber % 3 === 0 ? superAdmin! : 
                   order.orderNumber % 3 === 1 ? middleAdmin! : 
                   order.orderNumber % 3 === 2 ? lowAdmin! : courier!

    await prisma.order.create({
      data: {
        ...order,
        customerId: (order.orderNumber % 3) + 1, // Assign to different customers
        adminId: admin.id,
        orderStatus: order.orderStatus === 'DELIVERED' ? 'DELIVERED' : 'PENDING'
      }
    })
    
    console.log(`✅ Created order: #${order.orderNumber} for ${admin.name}`)
  }
}

/**
 * Main seed function
 */
async function main() {
  try {
    console.log('🌱 Starting database seeding...')
    
    await createTestUsers()
    await createTestCustomers()
    await createTestOrders()
    
    console.log('✅ Database seeding completed successfully!')
    console.log('')
    console.log('📊 Created data:')
    console.log('  - 4 test users with different roles')
    console.log('  - 3 test customers with various preferences')
    console.log('  - 3 test orders with different statuses')
    console.log('')
    console.log('🔑 Login credentials:')
    console.log('  Super Admin: super@admin.com / admin123')
    console.log('  Middle Admin: middle@admin.com / admin123')
    console.log('  Low Admin: low@admin.com / admin123')
    console.log('  Courier: courier@test.com / admin123')
    
  } catch (error) {
    console.error('❌ Seeding failed:', error)
    process.exit(1)
  }
}

// Run seed if called directly
if (require.main === module) {
  main()
}