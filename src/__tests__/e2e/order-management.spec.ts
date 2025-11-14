/**
 * E2E tests for order management flow
 */

import { test, expect } from '@playwright/test'
import { 
  TEST_USERS, 
  login, 
  createOrder, 
  waitForApiResponse,
  checkAccessibility,
  setMobileViewport,
  getPerformanceMetrics
} from './test-helpers'

test.describe('Order Management Flow', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, TEST_USERS.MIDDLE_ADMIN)
  })

  test('should display orders list correctly', async ({ page }) => {
    await page.goto('/orders')
    
    // Should show orders page header
    await expect(page.locator('h1')).toContainText('Orders')
    
    // Should show orders table
    await expect(page.locator('[data-testid="orders-table"]')).toBeVisible()
    
    // Should show create order button
    await expect(page.locator('[data-testid="create-order-button"]')).toBeVisible()
    
    await checkAccessibility(page)
  })

  test('should create new order successfully', async ({ page }) => {
    const orderData = {
      customerId: 'test-customer-id',
      deliveryAddress: '123 Test Street, Test City',
      deliveryDate: '2024-12-25',
      deliveryTime: 'morning',
      quantity: 2,
      calories: 1000,
      paymentMethod: 'CARD',
    }
    
    await createOrder(page, orderData)
    
    // Should show success message
    await expect(page.locator('[data-testid="success-message"]')).toContainText('Order created successfully')
    
    // Should redirect to orders list
    await expect(page).toHaveURL('/orders')
    
    // Should show new order in list
    await expect(page.locator('[data-testid="orders-table"]')).toContainText(orderData.deliveryAddress)
  })

  test('should validate order form inputs', async ({ page }) => {
    await page.goto('/orders')
    await page.click('[data-testid="create-order-button"]')
    
    // Test empty required fields
    await page.click('[data-testid="submit-order-button"]')
    await expect(page.locator('[data-testid="customer-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="address-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="date-error"]')).toBeVisible()
    
    // Test invalid date (past date)
    await page.fill('[data-testid="delivery-date"]', '2020-01-01')
    await page.click('[data-testid="submit-order-button"]')
    await expect(page.locator('[data-testid="date-error"]')).toContainText('must be in the future')
    
    // Test invalid quantity
    await page.fill('[data-testid="quantity"]', '0')
    await page.click('[data-testid="submit-order-button"]')
    await expect(page.locator('[data-testid="quantity-error"]')).toContainText('must be greater than 0')
  })

  test('should filter orders by status', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for orders to load
    await waitForApiResponse(page, '/api/orders')
    
    // Filter by pending status
    await page.selectOption('[data-testid="status-filter"]', 'PENDING')
    await waitForApiResponse(page, '/api/orders?status=PENDING')
    
    // Should show only pending orders
    const rows = page.locator('[data-testid="order-row"]')
    const count = await rows.count()
    
    for (let i = 0; i < count; i++) {
      await expect(rows.nth(i)).toContainText('PENDING')
    }
  })

  test('should filter orders by date range', async ({ page }) => {
    await page.goto('/orders')
    
    // Set date range filter
    await page.fill('[data-testid="start-date"]', '2024-12-01')
    await page.fill('[data-testid="end-date"]', '2024-12-31')
    await page.click('[data-testid="apply-date-filter"]')
    
    await waitForApiResponse(page, '/api/orders?startDate=')
    
    // Should show orders within date range
    const rows = page.locator('[data-testid="order-row"]')
    const count = await rows.count()
    
    // Verify at least one order is shown (assuming test data exists)
    expect(count).toBeGreaterThan(0)
  })

  test('should search orders by customer name', async ({ page }) => {
    await page.goto('/orders')
    
    // Search for specific customer
    await page.fill('[data-testid="search-input"]', 'Test Customer')
    await page.click('[data-testid="search-button"]')
    
    await waitForApiResponse(page, '/api/orders?search=')
    
    // Should show orders for searched customer
    await expect(page.locator('[data-testid="orders-table"]')).toContainText('Test Customer')
  })

  test('should paginate orders correctly', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for initial load
    await waitForApiResponse(page, '/api/orders')
    
    // Check if pagination exists
    const pagination = page.locator('[data-testid="pagination"]')
    if (await pagination.isVisible()) {
      // Go to next page
      await page.click('[data-testid="next-page"]')
      await waitForApiResponse(page, '/api/orders?page=2')
      
      // Should show different orders
      await expect(page.locator('[data-testid="orders-table"]')).toBeVisible()
      
      // Go to previous page
      await page.click('[data-testid="prev-page"]')
      await waitForApiResponse(page, '/api/orders?page=1')
      
      // Should return to first page
      await expect(page.locator('[data-testid="orders-table"]')).toBeVisible()
    }
  })

  test('should view order details', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for orders to load
    await waitForApiResponse(page, '/api/orders')
    
    // Click on first order
    const firstOrder = page.locator('[data-testid="order-row"]').first()
    if (await firstOrder.isVisible()) {
      await firstOrder.click()
      
      // Should show order details
      await expect(page).toHaveURL(/\/orders\/[^\/]+/)
      await expect(page.locator('[data-testid="order-details"]')).toBeVisible()
      await expect(page.locator('[data-testid="customer-info"]')).toBeVisible()
      await expect(page.locator('[data-testid="delivery-info"]')).toBeVisible()
    }
  })

  test('should update order status', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for orders to load
    await waitForApiResponse(page, '/api/orders')
    
    // Find a pending order
    const pendingOrder = page.locator('[data-testid="order-row"]').filter({ hasText: 'PENDING' }).first()
    if (await pendingOrder.isVisible()) {
      await pendingOrder.click()
      
      // Update status to in delivery
      await page.selectOption('[data-testid="status-select"]', 'IN_DELIVERY')
      await page.click('[data-testid="update-status-button"]')
      
      // Should show success message
      await expect(page.locator('[data-testid="success-message"]')).toContainText('Order status updated')
      
      // Should show new status
      await expect(page.locator('[data-testid="order-status"]')).toContainText('IN_DELIVERY')
    }
  })

  test('should delete order with confirmation', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for orders to load
    await waitForApiResponse(page, '/api/orders')
    
    // Find a test order to delete
    const testOrder = page.locator('[data-testid="order-row"]').first()
    if (await testOrder.isVisible()) {
      await testOrder.click()
      
      // Click delete button
      await page.click('[data-testid="delete-order-button"]')
      
      // Should show confirmation dialog
      await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible()
      await expect(page.locator('[data-testid="confirm-dialog"]')).toContainText('Are you sure?')
      
      // Confirm deletion
      await page.click('[data-testid="confirm-delete"]')
      
      // Should show success message
      await expect(page.locator('[data-testid="success-message"]')).toContainText('Order deleted')
      
      // Should redirect to orders list
      await expect(page).toHaveURL('/orders')
    }
  })

  test('should handle bulk operations', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for orders to load
    await waitForApiResponse(page, '/api/orders')
    
    // Select multiple orders
    const checkboxes = page.locator('[data-testid="order-checkbox"]')
    const count = await checkboxes.count()
    
    if (count >= 2) {
      await checkboxes.first().check()
      await checkboxes.nth(1).check()
      
      // Should show bulk actions
      await expect(page.locator('[data-testid="bulk-actions"]')).toBeVisible()
      
      // Perform bulk status update
      await page.selectOption('[data-testid="bulk-status-select"]', 'PAUSED')
      await page.click('[data-testid="bulk-update-button"]')
      
      // Should show success message
      await expect(page.locator('[data-testid="success-message"]')).toContainText('Orders updated')
    }
  })

  test('should export orders to CSV', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for orders to load
    await waitForApiResponse(page, '/api/orders')
    
    // Click export button
    const downloadPromise = page.waitForEvent('download')
    await page.click('[data-testid="export-csv-button"]')
    
    const download = await downloadPromise
    
    // Should download CSV file
    expect(download.suggestedFilename()).toMatch(/\.csv$/)
    
    // Verify file content (basic check)
    const path = await download.path()
    const fs = require('fs')
    const content = fs.readFileSync(path, 'utf8')
    expect(content).toContain('orderNumber')
    expect(content).toContain('customerName')
  })

  test('should work correctly on mobile devices', async ({ page }) => {
    await setMobileViewport(page)
    await page.goto('/orders')
    
    // Should show mobile-optimized layout
    await expect(page.locator('[data-testid="mobile-orders-list"]')).toBeVisible()
    
    // Should be able to create order on mobile
    await page.click('[data-testid="mobile-create-order-button"]')
    await expect(page.locator('[data-testid="order-form"]')).toBeVisible()
  })

  test('should handle network errors gracefully', async ({ page }) => {
    // Mock network failure
    await page.route('/api/orders', route => route.abort())
    
    await page.goto('/orders')
    
    // Should show error message
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible()
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Failed to load orders')
    
    // Should show retry button
    await expect(page.locator('[data-testid="retry-button"]')).toBeVisible()
  })

  test('should load within performance thresholds', async ({ page }) => {
    const startTime = Date.now()
    await page.goto('/orders')
    
    // Wait for orders to load
    await waitForApiResponse(page, '/api/orders')
    
    const loadTime = Date.now() - startTime
    
    // Should load within 3 seconds
    expect(loadTime).toBeLessThan(3000)
    
    // Check performance metrics
    const metrics = await getPerformanceMetrics(page)
    expect(metrics.firstContentfulPaint).toBeLessThan(2000)
    expect(metrics.largestContentfulPaint).toBeLessThan(3000)
  })

  test('should handle real-time updates', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for initial load
    await waitForApiResponse(page, '/api/orders')
    
    // Mock WebSocket connection for real-time updates
    await page.evaluate(() => {
      // Simulate real-time order update
      window.dispatchEvent(new CustomEvent('orderUpdate', {
        detail: {
          id: 'test-order-id',
          status: 'IN_DELIVERY'
        }
      }))
    })
    
    // Should show real-time notification
    await expect(page.locator('[data-testid="real-time-notification"]')).toBeVisible()
  })

  test('should maintain state during browser refresh', async ({ page }) => {
    await page.goto('/orders')
    
    // Apply filters
    await page.selectOption('[data-testid="status-filter"]', 'PENDING')
    await waitForApiResponse(page, '/api/orders?status=PENDING')
    
    // Refresh page
    await page.reload()
    
    // Should maintain filter state
    await expect(page.locator('[data-testid="status-filter"]')).toHaveValue('PENDING')
    await waitForApiResponse(page, '/api/orders?status=PENDING')
  })

  test('should handle keyboard navigation', async ({ page }) => {
    await page.goto('/orders')
    
    // Wait for orders to load
    await waitForApiResponse(page, '/api/orders')
    
    // Navigate with keyboard
    await page.keyboard.press('Tab')
    await expect(page.locator('[data-testid="create-order-button"]')).toBeFocused()
    
    await page.keyboard.press('Tab')
    await expect(page.locator('[data-testid="status-filter"]')).toBeFocused()
    
    // Open filter with Enter
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-testid="status-dropdown"]')).toBeVisible()
    
    // Navigate options with arrow keys
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    
    // Should apply filter
    await waitForApiResponse(page, '/api/orders?status=')
  })
})