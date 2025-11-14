import { toHaveNoViolations } from 'jest-axe'
import { expect } from '@jest/globals'

// Extend Jest matchers with axe-core matchers
expect.extend(toHaveNoViolations)

// Configure axe-core with WCAG 2.1 AA rules
export const axeConfig = {
  rules: {
    // Enable WCAG 2.1 AA level compliance
    'color-contrast': { enabled: true },
    'keyboard-navigation': { enabled: true },
    'focus-management-semantics': { enabled: true },
    'aria-labels': { enabled: true },
    'heading-order': { enabled: true },
    'landmark-roles': { enabled: true },
    'skip-link': { enabled: true },
    'form-field-multiple-labels': { enabled: true },
    'input-button-name': { enabled: true },
    'label-title-only': { enabled: true },
    'link-in-text-block': { enabled: true },
    'list': { enabled: true },
    'listitem': { enabled: true },
    'meta-viewport': { enabled: true },
    'page-has-heading-one': { enabled: true },
    'region': { enabled: true },
    'tabindex': { enabled: true },
    'table-duplicate-name': { enabled: true },
    'table-fake-caption': { enabled: true },
    'td-headers-attr': { enabled: true },
    'th-has-data-cells': { enabled: true },
    'valid-lang': { enabled: true },
    'video-caption': { enabled: true },
    // Additional WCAG 2.1 AA rules
    'aria-allowed-attr': { enabled: true },
    'aria-hidden-body': { enabled: true },
    'aria-hidden-focus': { enabled: true },
    'aria-input-field-name': { enabled: true },
    'aria-required-attr': { enabled: true },
    'aria-required-children': { enabled: true },
    'aria-required-parent': { enabled: true },
    'aria-roles': { enabled: true },
    'aria-valid-attr': { enabled: true },
    'aria-valid-attr-value': { enabled: true },
    'button-name': { enabled: true },
    'bypass': { enabled: true },
    'document-title': { enabled: true },
    'duplicate-id': { enabled: true },
    'frame-title': { enabled: true },
    'html-has-lang': { enabled: true },
    'image-alt': { enabled: true },
    'image-redundant-alt': { enabled: true },
    'link-name': { enabled: true },
    'link-in-text-block': { enabled: true },
    'meta-viewport-large': { enabled: true },
    'meta-viewport': { enabled: true },
    'object-alt': { enabled: true },
    'scrollable-region-focusable': { enabled: true },
    'select-name': { enabled: true },
    'skip-link': { enabled: true },
    'tabindex': { enabled: true },
    'table-headers': { enabled: true },
    'target-size': { enabled: true },
    'textarea-name': { enabled: true },
    'video-description': { enabled: true },
    'video-name': { enabled: true }
  },
  tags: ['wcag2aa', 'wcag21aa'],
  reporter: 'v2',
  runOnly: {
    type: 'tag',
    values: ['wcag2aa', 'wcag21aa']
  }
}

// Helper function to test accessibility with axe
export const testAccessibility = async (container: HTMLElement) => {
  const results = await (await import('jest-axe')).axe(container, axeConfig)
  expect(results).toHaveNoViolations()
  return results
}

// Helper function to test specific accessibility rules
export const testAccessibilityRule = async (
  container: HTMLElement,
  ruleId: string
) => {
  const { axe } = await import('jest-axe')
  const results = await axe(container, {
    ...axeConfig,
    runOnly: {
      type: 'rule',
      values: [ruleId]
    }
  })
  return results
}

// Helper function to test color contrast specifically
export const testColorContrast = async (container: HTMLElement) => {
  return testAccessibilityRule(container, 'color-contrast')
}

// Helper function to test keyboard navigation
export const testKeyboardNavigation = async (container: HTMLElement) => {
  const rules = ['keyboard', 'focus-order-semantics', 'tabindex']
  const { axe } = await import('jest-axe')
  
  for (const rule of rules) {
    const results = await axe(container, {
      ...axeConfig,
      runOnly: {
        type: 'rule',
        values: [rule]
      }
    })
    
    if (results.violations.length > 0) {
      console.warn(`Keyboard navigation issue found in rule: ${rule}`, results.violations)
    }
  }
  
  return results
}

// Helper function to test ARIA compliance
export const testAriaCompliance = async (container: HTMLElement) => {
  const rules = [
    'aria-allowed-attr',
    'aria-hidden-body',
    'aria-hidden-focus',
    'aria-input-field-name',
    'aria-required-attr',
    'aria-required-children',
    'aria-required-parent',
    'aria-roles',
    'aria-valid-attr',
    'aria-valid-attr-value'
  ]
  
  const { axe } = await import('jest-axe')
  const results = await axe(container, {
    ...axeConfig,
    runOnly: {
      type: 'rule',
      values: rules
    }
  })
  
  return results
}

// Helper function to test touch target accessibility (44px minimum)
export const testTouchTargetAccessibility = async (container: HTMLElement) => {
  const touchTargets = container.querySelectorAll('button, a, input, select, textarea, [role="button"], [role="link"], [role="menuitem"], [role="option"]')
  const violations: Array<{ element: string; issue: string }> = []
  
  touchTargets.forEach((target) => {
    const rect = target.getBoundingClientRect()
    const width = rect.width
    const height = rect.height
    const minSize = 44 // WCAG minimum touch target size
    
    if (width < minSize || height < minSize) {
      violations.push({
        element: target.tagName.toLowerCase() + (target.id ? '#' + target.id : ''),
        issue: `Touch target size (${Math.round(width)}x${Math.round(height)}px) is below minimum ${minSize}px`
      })
    }
  })
  
  return {
    violations,
    hasViolations: violations.length > 0
  }
}

// Helper function to test focus trap functionality
export const testFocusTrap = async (container: HTMLElement) => {
  const focusableElements = container.querySelectorAll(
    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )
  
  const violations: Array<{ element: string; issue: string }> = []
  
  // Test if focus is properly trapped within modal/dialog
  const modalElement = container.querySelector('[role="dialog"], [aria-modal="true"]')
  if (modalElement) {
    // Check if all focusable elements are within the modal
    focusableElements.forEach((element) => {
      if (!modalElement.contains(element)) {
        violations.push({
          element: element.tagName.toLowerCase() + (element.id ? '#' + element.id : ''),
          issue: 'Focusable element found outside modal/dialog'
        })
      }
    })
  }
  
  return {
    violations,
    hasViolations: violations.length > 0
  }
}

// Helper function to test screen reader announcements
export const testScreenReaderAnnouncements = async (container: HTMLElement) => {
  const liveRegions = container.querySelectorAll('[aria-live], [aria-atomic="true"]')
  const violations: Array<{ element: string; issue: string }> = []
  
  liveRegions.forEach((region) => {
    const liveAttribute = region.getAttribute('aria-live')
    const atomicAttribute = region.getAttribute('aria-atomic')
    
    if (!liveAttribute || !['polite', 'assertive', 'off'].includes(liveAttribute)) {
      violations.push({
        element: region.tagName.toLowerCase() + (region.id ? '#' + region.id : ''),
        issue: `Invalid aria-live value: ${liveAttribute}`
      })
    }
    
    if (atomicAttribute && !['true', 'false'].includes(atomicAttribute)) {
      violations.push({
        element: region.tagName.toLowerCase() + (region.id ? '#' + region.id : ''),
        issue: `Invalid aria-atomic value: ${atomicAttribute}`
      })
    }
  })
  
  return {
    violations,
    hasViolations: violations.length > 0
  }
}

// Helper function to test semantic structure
export const testSemanticStructure = async (container: HTMLElement) => {
  const violations: Array<{ element: string; issue: string }> = []
  
  // Check for proper heading hierarchy
  const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6')
  let previousLevel = 0
  
  headings.forEach((heading) => {
    const level = parseInt(heading.tagName.substring(1))
    if (level > previousLevel + 1) {
      violations.push({
        element: heading.tagName.toLowerCase() + (heading.id ? '#' + heading.id : ''),
        issue: `Heading level skipped from h${previousLevel} to h${level}`
      })
    }
    previousLevel = level
  })
  
  // Check for proper landmark usage
  const landmarks = container.querySelectorAll('[role="banner"], [role="navigation"], [role="main"], [role="contentinfo"], [role="search"], [role="complementary"]')
  const mainLandmarks = container.querySelectorAll('[role="main"], main')
  
  if (mainLandmarks.length === 0) {
    violations.push({
      element: 'document',
      issue: 'No main landmark found'
    })
  }
  
  if (mainLandmarks.length > 1) {
    violations.push({
      element: 'document',
      issue: 'Multiple main landmarks found'
    })
  }
  
  return {
    violations,
    hasViolations: violations.length > 0
  }
}

// Helper function to test form accessibility comprehensively
export const testComprehensiveFormAccessibility = async (container: HTMLElement) => {
  const forms = container.querySelectorAll('form')
  const violations: Array<{ element: string; issue: string }> = []
  
  forms.forEach((form) => {
    // Check for form submission method
    if (!form.hasAttribute('method') && !form.querySelector('button[type="submit"], input[type="submit"]')) {
      violations.push({
        element: 'form' + (form.id ? '#' + form.id : ''),
        issue: 'Form missing submit method or submit button'
      })
    }
    
    // Check for proper fieldset usage
    const fieldsets = form.querySelectorAll('fieldset')
    fieldsets.forEach((fieldset) => {
      const legend = fieldset.querySelector('legend')
      if (!legend) {
        violations.push({
          element: 'fieldset' + (fieldset.id ? '#' + fieldset.id : ''),
          issue: 'Fieldset missing legend element'
        })
      }
    })
    
    // Check for proper label associations
    const inputs = form.querySelectorAll('input, select, textarea')
    inputs.forEach((input) => {
      const id = input.id
      const label = form.querySelector(`label[for="${id}"]`)
      const ariaLabel = input.getAttribute('aria-label')
      const ariaLabelledBy = input.getAttribute('aria-labelledby')
      
      if (!label && !ariaLabel && !ariaLabelledBy && input.type !== 'hidden') {
        violations.push({
          element: input.tagName.toLowerCase() + (input.id ? '#' + input.id : ''),
          issue: 'Input missing label association'
        })
      }
    })
  })
  
  return {
    violations,
    hasViolations: violations.length > 0
  }
}

// Comprehensive accessibility test function
export const testComprehensiveAccessibility = async (container: HTMLElement) => {
  const results = {
    basic: await testAccessibility(container),
    colorContrast: await testColorContrast(container),
    keyboardNavigation: await testKeyboardNavigation(container),
    ariaCompliance: await testAriaCompliance(container),
    formAccessibility: await testComprehensiveFormAccessibility(container),
    touchTargets: await testTouchTargetAccessibility(container),
    focusTrap: await testFocusTrap(container),
    screenReaderAnnouncements: await testScreenReaderAnnouncements(container),
    semanticStructure: await testSemanticStructure(container)
  }
  
  // Combine all violations
  const allViolations = [
    ...results.basic.violations || [],
    ...results.colorContrast.violations || [],
    ...results.keyboardNavigation.violations || [],
    ...results.ariaCompliance.violations || [],
    ...results.formAccessibility.violations || [],
    ...results.touchTargets.violations || [],
    ...results.focusTrap.violations || [],
    ...results.screenReaderAnnouncements.violations || [],
    ...results.semanticStructure.violations || []
  ]
  
  return {
    ...results,
    allViolations,
    totalViolations: allViolations.length,
    isCompliant: allViolations.length === 0
  }
}

// Helper function to test form accessibility
export const testFormAccessibility = async (container: HTMLElement) => {
  const rules = [
    'form-field-multiple-labels',
    'label',
    'label-title-only',
    'input-button-name',
    'fieldset',
    'legend'
  ]
  
  const { axe } = await import('jest-axe')
  const results = await axe(container, {
    ...axeConfig,
    runOnly: {
      type: 'rule',
      values: rules
    }
  })
  
  return results
}

// Helper function to test heading structure
export const testHeadingStructure = async (container: HTMLElement) => {
  const rules = [
    'heading-order',
    'page-has-heading-one',
    'region'
  ]
  
  const { axe } = await import('jest-axe')
  const results = await axe(container, {
    ...axeConfig,
    runOnly: {
      type: 'rule',
      values: rules
    }
  })
  
  return results
}