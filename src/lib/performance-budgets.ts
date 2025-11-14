/**
 * Performance Budgets and Automated Testing
 * Provides comprehensive performance budget management and automated testing utilities
 */

export interface PerformanceBudget {
  /** Maximum bundle size in KB */
  maxSizeKB: number
  /** Maximum chunk size in KB */
  maxChunkSizeKB: number
  /** Maximum initial load time in ms */
  maxInitialLoadTime: number
  /** Maximum time to interactive in ms */
  maxTimeToInteractive: number
  /** Maximum cumulative layout shift score */
  maxCLS: number
  /** Maximum first contentful paint in ms */
  maxFCP: number
  /** Maximum largest contentful paint in ms */
  maxLCP: number
  /** Maximum speed index */
  maxSI: number
  /** Performance grade threshold */
  minGrade: 'A' | 'B' | 'C' | 'D' | 'F'
}

export interface BudgetViolation {
  /** Metric name */
  metric: string
  /** Current value */
  value: number
  /** Budget threshold */
  threshold: number
  /** Severity level */
  severity: 'error' | 'warning' | 'info'
  /** Violation message */
  message: string
  /** Recommendation */
  recommendation: string
}

export interface TestResult {
  /** Test name */
  name: string
  /** Test status */
  status: 'passed' | 'failed' | 'warning'
  /** Test duration in ms */
  duration: number
  /** Test results */
  results: any
  /** Test timestamp */
  timestamp: number
}

export interface AutomatedTestSuite {
  /** Test suite name */
  name: string
  /** Test configuration */
  config: any
  /** Test functions */
  tests: Record<string, () => Promise<TestResult>>
  /** Setup function */
  setup: () => Promise<void>
  /** Teardown function */
  teardown: () => Promise<void>
  /** Run function */
  run: () => Promise<TestResult[]>
}

/**
 * Performance Budget Manager
 * Manages performance budgets and automated testing
 */
export class PerformanceBudgetManager {
  private static instance: PerformanceBudgetManager
  private budget: PerformanceBudget
  private violations: BudgetViolation[] = []
  private testSuites: AutomatedTestSuite[] = []

  static getInstance(budget?: PerformanceBudget): PerformanceBudgetManager {
    if (!PerformanceBudgetManager.instance) {
      PerformanceBudgetManager.instance = new PerformanceBudgetManager(budget)
    }
    return PerformanceBudgetManager.instance
  }

  private constructor(budget?: PerformanceBudget) {
    this.budget = {
      maxSizeKB: 250, // 250KB
      maxChunkSizeKB: 50, // 50KB
      maxInitialLoadTime: 3000, // 3s
      maxTimeToInteractive: 5000, // 5s
      maxCLS: 0.1, // Good CLS score
      maxFCP: 1800, // 1.8s
      maxLCP: 2500, // 2.5s
      maxSI: 3.4, // Good Speed Index
      minGrade: 'B', // Minimum B grade
      ...budget
    }
  }

  /**
   * Add budget violation
   */
  addViolation(violation: BudgetViolation): void {
    this.violations.push(violation)
    
    // Log violation for debugging
    console.warn(`[Performance Budget] ${violation.severity.toUpperCase()}: ${violation.metric} (${violation.value}) - ${violation.threshold} - ${violation.message}`)
  }

  /**
   * Check metric against budget
   */
  checkMetric(metric: string, value: number): boolean {
    const threshold = this.budget[`max${metric}` as keyof PerformanceBudget]
    if (!threshold) return true
    
    const isViolation = value > threshold
    if (isViolation) {
      this.addViolation({
        metric,
        value,
        threshold,
        severity: value > threshold * 2 ? 'error' : 'warning',
        message: `${metric} exceeds budget threshold of ${threshold}`
      })
    }
    
    return !isViolation
  }

  /**
   * Get all violations
   */
  getViolations(): BudgetViolation[] {
    return [...this.violations]
  }

  /**
   * Clear all violations
   */
  clearViolations(): void {
    this.violations = []
  }

  /**
   * Get budget summary
   */
  getBudgetSummary(): {
    totalViolations: this.violations.length,
    errors: this.violations.filter(v => v.severity === 'error').length,
    warnings: this.violations.filter(v => v.severity === 'warning').length,
    info: this.violations.filter(v => v.severity === 'info').length
  }
  }

  /**
   * Register automated test suite
   */
  registerTestSuite(testSuite: AutomatedTestSuite): void {
    this.testSuites.push(testSuite)
  }

  /**
   * Run all registered test suites
   */
  async runAllTests(): Promise<TestResult[]> {
    const results: TestResult[] = []
    
    for (const testSuite of this.testSuites) {
      console.log(`[Performance Budget] Running test suite: ${testSuite.name}`)
      
      try {
        await testSuite.setup()
        const testResults = await testSuite.run()
        results.push(...testResults)
      } catch (error) {
        console.error(`[Performance Budget] Test suite ${testSuite.name} failed:`, error)
        
        results.push({
          name: testSuite.name,
          status: 'failed',
          duration: 0,
          timestamp: Date.now(),
          results: { error: error.message }
        })
      } finally {
        await testSuite.teardown()
      }
    }
    
    return results
  }

  /**
   * Generate performance report
   */
  generateReport(): string {
    const summary = this.getBudgetSummary()
    
    let report = 'Performance Budget Report\n'
    report += '========================\n'
    report += `Total Violations: ${summary.totalViolations}\n`
    report += `Errors: ${summary.errors}\n`
    report += `Warnings: ${summary.warnings}\n`
    report += `Info: ${summary.info}\n`
    report += '========================\n'
    
    if (summary.violations.length > 0) {
      report += 'Recommendations:\n'
      
      this.violations.forEach(violation => {
        report += `- ${violation.recommendation}\n`
      })
    }
    
    return report
  }
}

/**
 * Automated Test Suites
 */
export const AutomatedTestSuites = {
  /**
   * Bundle size test suite
   */
  bundleSize: {
    name: 'Bundle Size',
    config: {
      maxSizeKB: 250,
      maxChunkSizeKB: 50
    },
    setup: () => Promise<void>,
    run: () => Promise<TestResult[]> {
      const results: TestResult[] = []
      
      // Get bundle size from webpack stats
      const bundleStats = await this.getBundleStats()
      const totalSize = bundleStats.size || 0
      const totalSizeKB = Math.round(totalSize / 1024)
      
      // Check against budget
      const isWithinBudget = totalSizeKB <= 250
      const isWithinChunkBudget = bundleStats.chunks?.every(chunk => chunk.size <= 50 * 1024) || true
      
      results.push({
        name: 'Total Bundle Size',
        status: isWithinBudget ? 'passed' : 'failed',
        duration: 0,
        timestamp: Date.now(),
        results: {
          totalSize: totalSizeKB,
          totalSizeMB: Math.round(totalSizeKB / 1024 * 100) / 100,
          withinBudget: isWithinBudget,
          chunkBudget: isWithinChunkBudget
        }
      })
      
      if (!isWithinBudget) {
        results.push({
          name: 'Bundle Size Budget Violation',
          status: 'failed',
          duration: 0,
          timestamp: Date.now(),
          results: {
            message: `Bundle size ${totalSizeKB}KB exceeds budget of 250KB`,
            recommendation: 'Consider code splitting and tree shaking to reduce bundle size'
          }
        })
      }
      
      return results
    },
    teardown: () => Promise<void>
  },

  /**
   * Performance metrics test suite
   */
  performanceMetrics: {
    name: 'Performance Metrics',
    config: {
      maxInitialLoadTime: 3000,
      maxTimeToInteractive: 5000,
      maxFCP: 1800,
      maxLCP: 2500,
      maxCLS: 0.1
    },
    setup: () => Promise<void>,
    run: () => Promise<TestResult[]> {
      const results: TestResult[] = []
      
      // Get performance metrics
      const metrics = await this.getPerformanceMetrics()
      
      // Check against budget
      const isInitialLoadOK = metrics.fcp <= this.config.maxInitialLoadTime
      const isTTIOK = metrics.tti <= this.config.maxTimeToInteractive
      const isFCPOK = metrics.fcp <= this.config.maxFCP
      const isLCPOK = metrics.lcp <= this.config.maxLCP
      const isCLSOK = metrics.cls <= this.config.maxCLS
      
      results.push({
        name: 'Initial Load Time',
        status: isInitialLoadOK ? 'passed' : 'failed',
        duration: 0,
        timestamp: Date.now(),
        results: {
          value: metrics.fcp,
          threshold: this.config.maxInitialLoadTime,
          withinBudget: isInitialLoadOK
        }
      })
      
      results.push({
        name: 'Time to Interactive',
        status: isTTIOK ? 'passed' : 'failed',
        duration: 0,
        timestamp: Date.now(),
        results: {
          value: metrics.tti,
          threshold: this.config.maxTimeToInteractive,
          withinBudget: isTTIOK
        }
      })
      
      results.push({
        name: 'First Contentful Paint',
        status: isFCPOK ? 'passed' : 'failed',
        duration: 0,
        timestamp: Date.now(),
        results: {
          value: metrics.fcp,
          threshold: this.config.maxFCP,
          withinBudget: isFCPOK
        }
      })
      
      results.push({
        name: 'Cumulative Layout Shift',
        status: isCLSOK ? 'passed' : 'failed',
        duration: 0,
        timestamp: Date.now(),
        results: {
          value: metrics.cls,
          threshold: this.config.maxCLS,
          withinBudget: isCLSOK
        }
      })
      
      return results
    },
    teardown: () => Promise<void>
  },

  /**
   * Accessibility test suite
   */
  accessibility: {
    name: 'Accessibility',
    config: {
      // WCAG 2.1 AA compliance
      minContrastRatio: 4.5,
      minTouchTargetSize: 44,
      maxFocusTargets: 25
    },
    setup: () => Promise<void>,
    run: () => Promise<TestResult[]> {
      const results: TestResult[] = []
      
      // Run axe-core tests
      const axeResults = await this.runAxeTests()
      results.push(...axeResults)
      
      // Check keyboard navigation
      const keyboardResults = await this.testKeyboardNavigation()
      results.push(...keyboardResults)
      
      // Check focus management
      const focusResults = await this.testFocusManagement()
      results.push(...focusResults)
      
      return results
    },
    teardown: () => Promise<void>
  }
}

/**
 * Performance Budget and Testing Utilities
 */
export const PerformanceBudgetUtils = {
  /**
   * Create performance budget
   */
  createBudget(options: Partial<PerformanceBudget> = {}): PerformanceBudget {
    return {
      maxSizeKB: 250,
      maxChunkSizeKB: 50,
      maxInitialLoadTime: 3000,
      maxTimeToInteractive: 5000,
      maxFCP: 1800,
      maxLCP: 2500,
      maxCLS: 0.1,
      minGrade: 'B',
      ...options
    }
  },

  /**
   * Validate bundle against budget
   */
  validateBundle(bundleStats: any, budget: PerformanceBudget): boolean {
    const manager = PerformanceBudgetManager.getInstance(budget)
    const totalSize = bundleStats.size || 0
    const totalSizeKB = Math.round(totalSize / 1024)
    
    return manager.checkMetric('totalSize', totalSizeKB) &&
           manager.checkMetric('maxChunkSize', Math.max(...bundleStats.chunks?.map(chunk => chunk.size || 0)))
  },

  /**
   * Run automated performance tests
   */
  runAutomatedTests: async (): Promise<TestResult[]> => {
    const testSuites = [
      AutomatedTestSuites.bundleSize,
      AutomatedTestSuites.performanceMetrics,
      AutomatedTestSuites.accessibility
    ]
    
    const allResults: TestResult[] = []
    
    for (const testSuite of testSuites) {
      await testSuite.setup()
      const results = await testSuite.run()
      allResults.push(...results)
      await testSuite.teardown()
    }
    
    return allResults
  }
}