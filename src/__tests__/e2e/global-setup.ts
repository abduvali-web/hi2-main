/**
 * Global setup for E2E tests
 */

import { chromium, FullConfig } from '@playwright/test'
import { execSync } from 'child_process'
import path from 'path'

async function globalSetup(config: FullConfig) {
  console.log('🚀 Setting up E2E test environment...')
  
  // Set up test database
  process.env.DATABASE_URL = 'file:./e2e-test.db'
  
  try {
    // Reset database
    execSync('npx prisma db push --force-reset', {
      cwd: path.resolve(__dirname, '../../../..'),
      stdio: 'inherit',
    })
    
    // Seed test data
    execSync('npx tsx prisma/seed-e2e.ts', {
      cwd: path.resolve(__dirname, '../../../..'),
      stdio: 'inherit',
    })
    
    console.log('✅ Test database setup complete')
  } catch (error) {
    console.error('❌ Failed to set up test database:', error)
    throw error
  }
  
  // Launch browser for setup tasks
  const browser = await chromium.launch()
  const context = await browser.newContext()
  
  // Create test users if needed
  try {
    const page = await context.newPage()
    await page.goto(config.webServer?.url || 'http://localhost:3000')
    
    // Wait for app to be ready
    await page.waitForLoadState('networkidle')
    
    console.log('✅ Application is ready for E2E testing')
  } catch (error) {
    console.error('❌ Failed to verify application readiness:', error)
  } finally {
    await context.close()
    await browser.close()
  }
  
  console.log('🎉 E2E test environment setup complete')
}

export default globalSetup