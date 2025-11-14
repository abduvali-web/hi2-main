/**
 * Accessibility Utilities
 * WCAG 2.1 Level AA Compliance helpers
 */

/**
 * Check contrast ratio between two colors
 * WCAG AA requires 4.5:1 for normal text, 3:1 for large text
 */
export function getContrastRatio(rgb1: string, rgb2: string): number {
  const getLuminance = (rgb: string): number => {
    const values = rgb.match(/\d+/g)
    if (!values || values.length < 3) return 0

    const [r, g, b] = values.map((v) => {
      const val = parseInt(v) / 255
      return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4)
    })

    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  const lum1 = getLuminance(rgb1)
  const lum2 = getLuminance(rgb2)
  const lighter = Math.max(lum1, lum2)
  const darker = Math.min(lum1, lum2)

  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * Check if contrast ratio meets WCAG AA standards
 */
export function meetsWCAGAA(
  rgb1: string,
  rgb2: string,
  largeText = false
): boolean {
  const ratio = getContrastRatio(rgb1, rgb2)
  const requirement = largeText ? 3 : 4.5
  return ratio >= requirement
}

/**
 * Generate ARIA labels for common elements
 */
export const AriaLabels = {
  closeButton: 'Close dialog',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  previousPage: 'Go to previous page',
  nextPage: 'Go to next page',
  loading: 'Loading...',
  error: 'Error occurred',
  success: 'Success',
  noResults: 'No results found',
  toggleDarkMode: 'Toggle dark mode',
  toggleLanguage: 'Toggle language',
}

/**
 * Common ARIA attributes helper
 */
export const AriaAttributes = {
  /**
   * For expandable sections
   */
  expandable: (isExpanded: boolean) => ({
    'aria-expanded': isExpanded,
    'aria-controls': 'expandable-content',
  }),

  /**
   * For loading states
   */
  loading: (isLoading: boolean) => ({
    'aria-busy': isLoading,
    ...(isLoading && { 'aria-label': 'Loading' }),
  }),

  /**
   * For form errors
   */
  error: (error?: string) => ({
    'aria-invalid': !!error,
    ...(error && { 'aria-describedby': 'error-message' }),
  }),

  /**
   * For disabled elements
   */
  disabled: (isDisabled: boolean) => ({
    'aria-disabled': isDisabled,
    ...(isDisabled && { tabIndex: -1 }),
  }),

  /**
   * For hidden elements
   */
  hidden: (isHidden: boolean) => ({
    'aria-hidden': isHidden,
    ...(isHidden && { display: 'none' }),
  }),

  /**
   * For required form fields
   */
  required: (isRequired: boolean) => ({
    'aria-required': isRequired,
    required: isRequired,
  }),

  /**
   * For custom tooltips
   */
  tooltip: (tooltipId: string) => ({
    'aria-describedby': tooltipId,
  }),
}

/**
 * Keyboard navigation helpers
 */
export const KeyboardHelpers = {
  /**
   * Check if key was pressed
   */
  isKey: (event: KeyboardEvent, key: string): boolean => {
    return event.key === key || event.code === key
  },

  /**
   * Common keyboard shortcuts
   */
  keys: {
    ESCAPE: 'Escape',
    ENTER: 'Enter',
    SPACE: ' ',
    TAB: 'Tab',
    ARROW_UP: 'ArrowUp',
    ARROW_DOWN: 'ArrowDown',
    ARROW_LEFT: 'ArrowLeft',
    ARROW_RIGHT: 'ArrowRight',
  },

  /**
   * Handle tab trapping in modals
   */
  trapTabKey: (event: KeyboardEvent, container: HTMLElement) => {
    if (event.key !== 'Tab') return

    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (event.shiftKey) {
      if (document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      }
    } else {
      if (document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }
  },
}

/**
 * Screen reader announcement helper
 */
export class ScreenReaderAnnouncer {
  private container: HTMLElement

  constructor() {
    this.container = document.createElement('div')
    this.container.setAttribute('role', 'status')
    this.container.setAttribute('aria-live', 'polite')
    this.container.setAttribute('aria-atomic', 'true')
    this.container.style.position = 'absolute'
    this.container.style.left = '-10000px'
    this.container.style.width = '1px'
    this.container.style.height = '1px'
    this.container.style.overflow = 'hidden'
    document.body.appendChild(this.container)
  }

  announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
    this.container.setAttribute('aria-live', priority)
    this.container.textContent = message
  }

  clear() {
    this.container.textContent = ''
  }

  destroy() {
    this.container.remove()
  }
}

/**
 * Focus management helper
 */
export class FocusManager {
  private previousActive: HTMLElement | null = null

  capture() {
    this.previousActive = document.activeElement as HTMLElement
  }

  restore() {
    this.previousActive?.focus()
  }

  focus(element: HTMLElement) {
    element.focus()
  }

  focusFirst(container: HTMLElement) {
    const focusable = container.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    focusable?.focus()
  }
}

/**
 * Skip links for keyboard navigation
 */
export function createSkipLinks() {
  const skipLinks = [
    { href: '#main-content', text: 'Skip to main content' },
    { href: '#navigation', text: 'Skip to navigation' },
    { href: '#footer', text: 'Skip to footer' },
  ]

  return skipLinks.map((link) => ({
    href: link.href,
    text: link.text,
    className:
      'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md',
  }))
}

/**
 * Announce page changes for SPAs
 */
export function announcePageChange(pageTitle: string) {
  const announcer = new ScreenReaderAnnouncer()
  announcer.announce(`Navigated to ${pageTitle} page`)
  
  // Clear after announcement is read
  setTimeout(() => announcer.destroy(), 1000)
}

/**
 * Check accessibility compliance of HTML element
 */
export function checkA11yCompliance(element: HTMLElement): {
  hasAltText: boolean
  hasLabel: boolean
  hasAriaLabel: boolean
  contrastRatio?: number
  errors: string[]
} {
  const errors: string[] = []

  // Check images
  if (element.tagName === 'IMG' && !element.getAttribute('alt')) {
    errors.push('Image missing alt text')
  }

  // Check form inputs
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName)) {
    const id = element.getAttribute('id')
    const label = id ? document.querySelector(`label[for="${id}"]`) : null
    if (!label && !element.getAttribute('aria-label')) {
      errors.push('Form field missing label')
    }
  }

  // Check buttons
  if (element.tagName === 'BUTTON' && !element.textContent?.trim() && !element.getAttribute('aria-label')) {
    errors.push('Button missing text or aria-label')
  }

  return {
    hasAltText: !!element.getAttribute('alt'),
    hasLabel: !!element.getAttribute('aria-label'),
    hasAriaLabel: !!element.getAttribute('aria-label'),
    errors,
  }
}
