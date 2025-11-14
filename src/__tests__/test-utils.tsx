/**
 * Test utilities and custom render function
 */

import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from '@/components/ui/toaster'
import { ConsentProvider } from '@/contexts/ConsentContext'

/**
 * Custom render function that includes providers
 */
function AllTheProviders({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <ConsentProvider>
        {children}
        <Toaster />
      </ConsentProvider>
    </QueryClientProvider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options })

// Re-export everything from React Testing Library
export * from '@testing-library/react'
export { customRender as render }

/**
 * Mock localStorage
 */
export const mockLocalStorage = () => {
  const store: Record<string, string> = {}

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString()
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      Object.keys(store).forEach((key) => {
        delete store[key]
      })
    },
    get length() {
      return Object.keys(store).length
    },
    key: (index: number) => {
      return Object.keys(store)[index] || null
    },
  }
}

/**
 * Mock window.location
 */
export const mockLocation = () => {
  const mockLocation = {
    href: '',
    hash: '',
    hostname: 'localhost',
    pathname: '/',
    port: '3000',
    protocol: 'http:',
    search: '',
    reload: jest.fn(),
  }

  Object.defineProperty(window, 'location', {
    value: mockLocation,
    writable: true,
  })

  return mockLocation
}

/**
 * Mock fetch API
 */
export const mockFetch = (response: any, status = 200) => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: async () => response,
      text: async () => JSON.stringify(response),
    })
  ) as jest.Mock
}

/**
 * Wait for async operations
 */
export const waitForAsync = () =>
  new Promise((resolve) => setTimeout(resolve, 0))

/**
 * Create a test user with default values
 */
export const createTestUser = (overrides = {}) => ({
  id: 'test-user-id',
  email: 'test@example.com',
  name: 'Test User',
  role: 'SUPER_ADMIN',
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
})

/**
 * Create a test customer with default values
 */
export const createTestCustomer = (overrides = {}) => ({
  id: 'test-customer-id',
  name: 'Test Customer',
  phone: '+1234567890',
  address: '123 Test Street',
  preferences: null,
  orderPattern: null,
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
})

/**
 * Create a test order with default values
 */
export const createTestOrder = (overrides = {}) => ({
  id: 'test-order-id',
  orderNumber: 1,
  customerId: 'test-customer-id',
  adminId: 'test-user-id',
  courierId: null,
  deliveryAddress: '123 Test Street',
  deliveryDate: new Date().toISOString(),
  deliveryTime: 'morning',
  quantity: 1,
  calories: 500,
  specialFeatures: null,
  paymentStatus: 'PAID',
  paymentMethod: 'CARD',
  orderStatus: 'PENDING',
  isPrepaid: false,
  deliveredAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
})

/**
 * Create a test action log with default values
 */
export const createTestActionLog = (overrides = {}) => ({
  id: 'test-action-log-id',
  adminId: 'test-user-id',
  action: 'CREATE_ORDER',
  entityType: 'order',
  entityId: 'test-order-id',
  oldValues: null,
  newValues: JSON.stringify({ status: 'PENDING' }),
  description: 'Created new order',
  createdAt: new Date().toISOString(),
  ...overrides,
})

/**
 * Mock API response helper
 */
export const mockApiResponse = (data: any, status = 200) => ({
  success: true,
  data,
  meta: {
    timestamp: new Date().toISOString(),
  },
  status,
})

/**
 * Mock API error response helper
 */
export const mockApiError = (code: string, message: string, status = 400) => ({
  success: false,
  error: {
    code,
    message,
  },
  meta: {
    timestamp: new Date().toISOString(),
  },
  status,
})

/**
 * Setup common mocks for tests
 */
export const setupCommonMocks = () => {
  // Mock localStorage
  Object.defineProperty(window, 'localStorage', {
    value: mockLocalStorage(),
    writable: true,
  })

  // Mock location
  mockLocation()

  // Mock matchMedia
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: jest.fn(), // deprecated
      removeListener: jest.fn(), // deprecated
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  })

  // Mock ResizeObserver
  global.ResizeObserver = jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  }))
}

/**
 * Clean up common mocks after tests
 */
export const cleanupCommonMocks = () => {
  jest.clearAllMocks()
  jest.restoreAllMocks()
}
