/**
 * E2E test helpers and utilities
 */

import { Page, BrowserContext } from '@playwright/test'

export interface TestUser {
  email: string
  password: string
  name: string
  role: string
}

export const TEST_USERS: Record<string, TestUser> = {
  SUPER_ADMIN: {
    email: 'superadmin@test.com',
    password: 'password123',
    name: 'Super Admin',
    role: 'SUPER_ADMIN',
  },
  MIDDLE_ADMIN: {
    email: 'middleadmin@test.com',
    password: 'password123',
    name: 'Middle Admin',
    role: 'MIDDLE_ADMIN',
  },
  LOW_ADMIN: {
    email: 'lowadmin@test.com',
    password: 'password123',
    name: 'Low Admin',
    role: 'LOW_ADMIN',
  },
  COURIER: {
    email: 'courier@test.com',
    password: 'password123',
    name: 'Courier',
    role: 'COURIER',
  },
}

/**
 * Login helper for E2E tests
 */
export async function login(page: Page, user: TestUser): Promise<void> {
  await page.goto('/login')
  
  // Fill login form
  await page.fill('input[name="email"]', user.email)
  await page.fill('input[name="password"]', user.password)
  
  // Submit form
  await page.click('button[type="submit"]')
  
  // Wait for successful login (redirect to dashboard)
  await page.waitForURL('**/dashboard')
  
  // Verify user is logged in
  await expect(page.locator('[data-testid="user-menu"]')).toBeVisible()
}

/**
 * Logout helper for E2E tests
 */
export async function logout(page: Page): Promise<void> {
  // Click user menu
  await page.click('[data-testid="user-menu"]')
  
  // Click logout
  await page.click('[data-testid="logout-button"]')
  
  // Wait for redirect to login
  await page.waitForURL('**/login')
}

/**
 * Create order helper
 */
export async function createOrder(page: Page, orderData: {
  customerId: string
  deliveryAddress: string
  deliveryDate: string
  deliveryTime: string
  quantity: number
  calories: number
  paymentMethod: string
}): Promise<void> {
  // Navigate to orders page
  await page.goto('/orders')
  
  // Click create order button
  await page.click('[data-testid="create-order-button"]')
  
  // Fill order form
  await page.selectOption('[data-testid="customer-select"]', orderData.customerId)
  await page.fill('[data-testid="delivery-address"]', orderData.deliveryAddress)
  await page.fill('[data-testid="delivery-date"]', orderData.deliveryDate)
  await page.selectOption('[data-testid="delivery-time"]', orderData.deliveryTime)
  await page.fill('[data-testid="quantity"]', orderData.quantity.toString())
  await page.fill('[data-testid="calories"]', orderData.calories.toString())
  await page.selectOption('[data-testid="payment-method"]', orderData.paymentMethod)
  
  // Submit form
  await page.click('[data-testid="submit-order-button"]')
  
  // Wait for success message
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
  
  // Verify order appears in list
  await expect(page.locator('[data-testid="order-list"]')).toContainText(orderData.deliveryAddress)
}

/**
 * Wait for API response
 */
export async function waitForApiResponse(page: Page, urlPattern: string): Promise<any> {
  return await page.waitForResponse(response => 
    response.url().includes(urlPattern) && response.status() === 200
  )
}

/**
 * Take screenshot on failure
 */
export async function takeScreenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ 
    path: `test-results/screenshots/${name}-${Date.now()}.png`,
    fullPage: true 
  })
}

/**
 * Mock API responses
 */
export async function mockApiResponse(page: Page, urlPattern: string, response: any): Promise<void> {
  await page.route(urlPattern, route => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response),
    })
  })
}

/**
 * Check accessibility
 */
export async function checkAccessibility(page: Page): Promise<void> {
  // This would integrate with axe-core for accessibility testing
  // For now, just check for basic accessibility issues
  const issues = await page.evaluate(() => {
    const images = document.querySelectorAll('img:not([alt])')
    const buttons = document.querySelectorAll('button:not([aria-label]):not([aria-labelledby])')
    const inputs = document.querySelectorAll('input:not([aria-label]):not([aria-labelledby])')
    
    return {
      imagesWithoutAlt: images.length,
      buttonsWithoutLabel: buttons.length,
      inputsWithoutLabel: inputs.length,
    }
  })
  
  expect(issues.imagesWithoutAlt).toBe(0)
  expect(issues.buttonsWithoutLabel).toBe(0)
  expect(issues.inputsWithoutLabel).toBe(0)
}

/**
 * Performance metrics helper
 */
export async function getPerformanceMetrics(page: Page): Promise<{
  loadTime: number
  firstContentfulPaint: number
  largestContentfulPaint: number
}> {
  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
    const paint = performance.getEntriesByType('paint')
    
    const firstContentfulPaint = paint.find(entry => entry.name === 'first-contentful-paint')?.startTime || 0
    const largestContentfulPaint = performance.getEntriesByType('largest-contentful-paint')[0]?.startTime || 0
    
    return {
      loadTime: navigation.loadEventEnd - navigation.loadEventStart,
      firstContentfulPaint,
      largestContentfulPaint,
    }
  })
  
  return metrics
}

/**
 * Mobile viewport helper
 */
export async function setMobileViewport(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 })
}

/**
 * Tablet viewport helper
 */
export async function setTabletViewport(page: Page): Promise<void> {
  await page.setViewportSize({ width: 768, height: 1024 })
}

/**
 * Desktop viewport helper
 */
export async function setDesktopViewport(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1920, height: 1080 })
}

/**
 * Network throttling helper
 */
export async function setSlowNetwork(page: Page): Promise<void> {
  await page.route('**/*', route => {
    // Simulate slow 3G network
    setTimeout(() => route.continue(), 1000)
  })
}

/**
 * Offline mode helper
 */
export async function setOfflineMode(page: Page): Promise<void> {
  await page.context().setOffline(true)
}

/**
 * Online mode helper
 */
export async function setOnlineMode(page: Page): Promise<void> {
  await page.context().setOffline(false)
}

/**
 * Geolocation helper
 */
export async function setGeolocation(page: Page, latitude: number, longitude: number): Promise<void> {
  await page.context().setGeolocation({ latitude, longitude })
}

/**
 * Permissions helper
 */
export async function grantPermissions(context: BrowserContext, permissions: string[]): Promise<void> {
  await context.grantPermissions(permissions)
}

/**
 * Dark mode helper
 */
export async function setDarkMode(page: Page): Promise<void> {
  await page.emulateMedia({ colorScheme: 'dark' })
}

/**
 * Light mode helper
 */
export async function setLightMode(page: Page): Promise<void> {
  await page.emulateMedia({ colorScheme: 'light' })
}

/**
 * Reduced motion helper
 */
export async function setReducedMotion(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
}

/**
 * High contrast mode helper
 */
export async function setHighContrast(page: Page): Promise<void> {
  await page.emulateMedia({ forcedColors: 'active' })
}