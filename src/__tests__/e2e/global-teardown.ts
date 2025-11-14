/**
 * Global teardown for E2E tests
 */

import { FullConfig } from '@playwright/test'
import { execSync } from 'child_process'
import path from 'path'

async function globalTeardown(config: FullConfig) {
  console.log('🧹 Cleaning up E2E test environment...')
  
  try {
    // Clean up test database
    const testDbPath = path.resolve(__dirname, '../../../e2e-test.db')
    
    // Remove test database file
    if (require('fs').existsSync(testDbPath)) {
      require('fs').unlinkSync(testDbPath)
      console.log('✅ Test database cleaned up')
    }
    
    console.log('🎉 E2E test environment cleanup complete')
  } catch (error) {
    console.error('❌ Failed to clean up E2E test environment:', error)
  }
}

export default globalTeardown