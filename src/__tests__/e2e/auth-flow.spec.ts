/**
 * E2E tests for authentication flow
 */

import { test, expect } from '@playwright/test'
import { 
  TEST_USERS, 
  login, 
  logout, 
  takeScreenshot, 
  checkAccessibility,
  setMobileViewport,
  setDarkMode,
  setSlowNetwork
} from './test-helpers'

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('should display login page correctly', async ({ page }) => {
    await expect(page).toHaveTitle(/Delivery Management/)
    await expect(page.locator('h1')).toContainText('Login')
    await expect(page.locator('input[name="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.locator('button[type="submit"]')).toBeVisible()
    
    await checkAccessibility(page)
  })

  test('should login successfully with valid credentials', async ({ page }) => {
    await login(page, TEST_USERS.SUPER_ADMIN)
    
    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('[data-testid="user-menu"]')).toContainText(TEST_USERS.SUPER_ADMIN.name)
    
    // Should show dashboard content
    await expect(page.locator('[data-testid="dashboard-stats"]')).toBeVisible()
  })

  test('should show error with invalid credentials', async ({ page }) => {
    await page.goto('/login')
    
    // Try to login with invalid credentials
    await page.fill('input[name="email"]', 'invalid@test.com')
    await page.fill('input[name="password"]', 'wrongpassword')
    await page.click('button[type="submit"]')
    
    // Should show error message
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Invalid credentials')
    
    // Should stay on login page
    await expect(page).toHaveURL('/login')
  })

  test('should logout successfully', async ({ page }) => {
    await login(page, TEST_USERS.MIDDLE_ADMIN)
    await logout(page)
    
    // Should redirect to login page
    await expect(page).toHaveURL('/login')
    
    // Should not show user menu
    await expect(page.locator('[data-testid="user-menu"]')).not.toBeVisible()
  })

  test('should handle session expiration', async ({ page }) => {
    await login(page, TEST_USERS.LOW_ADMIN)
    
    // Clear localStorage to simulate session expiration
    await page.evaluate(() => {
      localStorage.clear()
    })
    
    // Try to access protected page
    await page.goto('/dashboard')
    
    // Should redirect to login
    await expect(page).toHaveURL('/login')
  })

  test('should remember login state across page refreshes', async ({ page }) => {
    await login(page, TEST_USERS.COURIER)
    
    // Refresh page
    await page.reload()
    
    // Should still be logged in
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible()
  })

  test('should work correctly on mobile devices', async ({ page }) => {
    await setMobileViewport(page)
    await login(page, TEST_USERS.SUPER_ADMIN)
    
    // Should show mobile-optimized layout
    await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible()
    await expect(page.locator('[data-testid="dashboard-stats"]')).toBeVisible()
  })

  test('should work correctly in dark mode', async ({ page }) => {
    await setDarkMode(page)
    await login(page, TEST_USERS.MIDDLE_ADMIN)
    
    // Should apply dark mode styles
    const body = page.locator('body')
    await expect(body).toHaveClass(/dark/)
  })

  test('should handle slow network conditions', async ({ page }) => {
    await setSlowNetwork(page)
    
    const startTime = Date.now()
    await login(page, TEST_USERS.LOW_ADMIN)
    const endTime = Date.now()
    
    // Should complete login even with slow network
    await expect(page).toHaveURL('/dashboard')
    
    // Should show loading state
    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible()
    
    // Login should complete within reasonable time
    expect(endTime - startTime).toBeLessThan(10000) // 10 seconds
  })

  test('should validate form inputs correctly', async ({ page }) => {
    await page.goto('/login')
    
    // Test empty email
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible()
    
    // Test invalid email format
    await page.fill('input[name="email"]', 'invalid-email')
    await page.click('button[type="submit"]')
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible()
    
    // Test empty password
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', '')
    await page.click('button[type="submit"]')
    await expect(page.locator('[data-testid="password-error"]')).toBeVisible()
  })

  test('should handle keyboard navigation', async ({ page }) => {
    await page.goto('/login')
    
    // Tab through form fields
    await page.keyboard.press('Tab')
    await expect(page.locator('input[name="email"]')).toBeFocused()
    
    await page.keyboard.press('Tab')
    await expect(page.locator('input[name="password"]')).toBeFocused()
    
    await page.keyboard.press('Tab')
    await expect(page.locator('button[type="submit"]')).toBeFocused()
    
    // Submit with Enter key
    await page.fill('input[name="email"]', TEST_USERS.SUPER_ADMIN.email)
    await page.fill('input[name="password"]', TEST_USERS.SUPER_ADMIN.password)
    await page.keyboard.press('Enter')
    
    await expect(page).toHaveURL('/dashboard')
  })

  test('should show appropriate error messages for different scenarios', async ({ page }) => {
    await page.goto('/login')
    
    // Test non-existent user
    await page.fill('input[name="email"]', 'nonexistent@test.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Invalid credentials')
    
    // Test wrong password
    await page.fill('input[name="email"]', TEST_USERS.SUPER_ADMIN.email)
    await page.fill('input[name="password"]', 'wrongpassword')
    await page.click('button[type="submit"]')
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Invalid credentials')
  })

  test('should handle multiple failed login attempts', async ({ page }) => {
    await page.goto('/login')
    
    // Make multiple failed attempts
    for (let i = 0; i < 5; i++) {
      await page.fill('input[name="email"]', TEST_USERS.SUPER_ADMIN.email)
      await page.fill('input[name="password"]', 'wrongpassword')
      await page.click('button[type="submit"]')
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
    }
    
    // Should still allow login attempts (rate limiting would be tested at API level)
    await page.fill('input[name="email"]', TEST_USERS.SUPER_ADMIN.email)
    await page.fill('input[name="password"]', TEST_USERS.SUPER_ADMIN.password)
    await page.click('button[type="submit"]')
    
    await expect(page).toHaveURL('/dashboard')
  })

  test('should redirect correctly after login based on role', async ({ page }) => {
    // Test different user roles redirect to appropriate pages
    await login(page, TEST_USERS.SUPER_ADMIN)
    await expect(page).toHaveURL('/super-admin')
    await logout(page)
    
    await login(page, TEST_USERS.MIDDLE_ADMIN)
    await expect(page).toHaveURL('/middle-admin')
    await logout(page)
    
    await login(page, TEST_USERS.LOW_ADMIN)
    await expect(page).toHaveURL('/low-admin')
    await logout(page)
    
    await login(page, TEST_USERS.COURIER)
    await expect(page).toHaveURL('/courier')
  })

  test('should handle browser back button correctly', async ({ page }) => {
    await login(page, TEST_USERS.SUPER_ADMIN)
    
    // Navigate to another page
    await page.goto('/orders')
    
    // Use browser back button
    await page.goBack()
    
    // Should go back to dashboard
    await expect(page).toHaveURL('/super-admin')
  })

  test('should handle browser refresh during login', async ({ page }) => {
    await page.goto('/login')
    
    // Fill form partially
    await page.fill('input[name="email"]', TEST_USERS.SUPER_ADMIN.email)
    
    // Refresh page
    await page.reload()
    
    // Form should be reset
    await expect(page.locator('input[name="email"]')).toBeEmpty()
    await expect(page.locator('input[name="password"]')).toBeEmpty()
  })

  test('should take screenshot on failure', async ({ page }) => {
    await page.goto('/login')
    
    // This would normally fail, but we're testing the screenshot functionality
    try {
      await expect(page.locator('[data-testid="non-existent-element"]')).toBeVisible()
    } catch (error) {
      await takeScreenshot(page, 'login-failure')
      throw error
    }
  })
})