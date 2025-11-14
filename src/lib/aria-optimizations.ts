/**
 * Screen Reader Optimizations and ARIA Label Management
 * Provides comprehensive ARIA support for screen readers
 */

import React from 'react'

export interface AriaLabelOptions {
  /** Accessible name for the element */
  label?: string
  /** Additional description for complex elements */
  description?: string
  /** Current state of the element */
  state?: 'busy' | 'checked' | 'disabled' | 'expanded' | 'grabbed' | 'hidden' | 'invalid' | 'pressed' | 'selected'
  /** Required field indicator */
  required?: boolean
  /** Current value for form elements */
  value?: string | number
  /** Minimum and maximum values */
  min?: number
  max?: number
  /** Current position in a set */
  posInSet?: number
  /** Total number of items in the set */
  setSize?: number
  /** Error message */
  errorMessage?: string
  /** Validation message */
  validationMessage?: string
  /** Live region settings */
  live?: 'off' | 'polite' | 'assertive'
  /** Atomic setting for live regions */
  atomic?: boolean
  /** Relevance setting for live regions */
  relevant?: string
}

export interface ScreenReaderAnnouncement {
  /** Message to announce */
  message: string
  /** Priority level */
  priority?: 'polite' | 'assertive'
  /** Whether to clear previous announcements */
  clear?: boolean
  /** Timeout before clearing */
  timeout?: number
}

/**
 * ARIA Label Manager
 * Manages dynamic ARIA labels and screen reader announcements
 */
export class AriaLabelManager {
  private static instance: AriaLabelManager
  private announcementContainer: HTMLElement | null = null
  private announcementQueue: ScreenReaderAnnouncement[] = []
  private isProcessing = false

  private constructor() {
    this.createAnnouncementContainer()
  }

  static getInstance(): AriaLabelManager {
    if (!AriaLabelManager.instance) {
      AriaLabelManager.instance = new AriaLabelManager()
    }
    return AriaLabelManager.instance
  }

  /**
   * Create announcement container for screen readers
   */
  private createAnnouncementContainer() {
    if (typeof document === 'undefined') return

    this.announcementContainer = document.createElement('div')
    this.announcementContainer.setAttribute('aria-live', 'polite')
    this.announcementContainer.setAttribute('aria-atomic', 'true')
    this.announcementContainer.className = 'sr-only'
    this.announcementContainer.style.position = 'absolute'
    this.announcementContainer.style.left = '-10000px'
    this.announcementContainer.style.width = '1px'
    this.announcementContainer.style.height = '1px'
    this.announcementContainer.style.overflow = 'hidden'
    
    document.body.appendChild(this.announcementContainer)
  }

  /**
   * Announce message to screen readers
   */
  announce(announcement: ScreenReaderAnnouncement) {
    this.announcementQueue.push({
      ...announcement,
      priority: announcement.priority || 'polite'
    })

    this.processQueue()
  }

  /**
   * Process announcement queue
   */
  private async processQueue() {
    if (this.isProcessing || this.announcementQueue.length === 0) return

    this.isProcessing = true

    while (this.announcementQueue.length > 0) {
      const announcement = this.announcementQueue.shift()!
      
      if (this.announcementContainer) {
        // Update live region settings
        this.announcementContainer.setAttribute('aria-live', announcement.priority)
        this.announcementContainer.setAttribute('aria-atomic', announcement.atomic ? 'true' : 'false')
        
        if (announcement.relevant) {
          this.announcementContainer.setAttribute('aria-relevant', announcement.relevant)
        }

        // Set message
        this.announcementContainer.textContent = announcement.message

        // Clear after timeout if specified
        if (announcement.clear || announcement.timeout) {
          const timeout = announcement.timeout || 1000
          setTimeout(() => {
            if (this.announcementContainer) {
              this.announcementContainer.textContent = ''
            }
          }, timeout)
        }

        // Wait for screen reader to process
        await new Promise(resolve => setTimeout(resolve, 100))
      }
    }

    this.isProcessing = false
  }

  /**
   * Clear all announcements
   */
  clear() {
    if (this.announcementContainer) {
      this.announcementContainer.textContent = ''
    }
    this.announcementQueue = []
  }

  /**
   * Destroy the manager
   */
  destroy() {
    if (this.announcementContainer) {
      document.body.removeChild(this.announcementContainer)
      this.announcementContainer = null
    }
  }
}

/**
 * Generate ARIA attributes based on options
 */
export function generateAriaAttributes(options: AriaLabelOptions): Record<string, string | boolean> {
  const attributes: Record<string, string | boolean> = {}

  // Label and description
  if (options.label) {
    attributes['aria-label'] = options.label
  }
  
  if (options.description) {
    attributes['aria-describedby'] = options.description
  }

  // State attributes
  if (options.state) {
    attributes[`aria-${options.state}`] = 'true'
  }

  // Required field
  if (options.required) {
    attributes['aria-required'] = 'true'
  }

  // Value attributes
  if (options.value !== undefined) {
    attributes['aria-valuenow'] = options.value.toString()
  }

  if (options.min !== undefined) {
    attributes['aria-valuemin'] = options.min.toString()
  }

  if (options.max !== undefined) {
    attributes['aria-valuemax'] = options.max.toString()
  }

  // Set size and position
  if (options.posInSet !== undefined) {
    attributes['aria-posinset'] = options.posInSet.toString()
  }

  if (options.setSize !== undefined) {
    attributes['aria-setsize'] = options.setSize.toString()
  }

  // Error and validation
  if (options.errorMessage) {
    attributes['aria-errormessage'] = options.errorMessage
  }

  if (options.validationMessage) {
    attributes['aria-invalid'] = 'true'
    attributes['aria-describedby'] = options.validationMessage
  }

  // Live region attributes
  if (options.live) {
    attributes['aria-live'] = options.live
  }

  if (options.atomic !== undefined) {
    attributes['aria-atomic'] = options.atomic.toString()
  }

  if (options.relevant) {
    attributes['aria-relevant'] = options.relevant
  }

  return attributes
}

/**
 * React Hook for ARIA labels
 */
export function useAriaLabels(options: AriaLabelOptions) {
  return React.useMemo(() => generateAriaAttributes(options), Object.values(options))
}

/**
 * React Hook for screen reader announcements
 */
export function useScreenReaderAnnouncement() {
  const manager = React.useMemo(() => AriaLabelManager.getInstance(), [])

  const announce = React.useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    manager.announce({ message, priority })
  }, [manager])

  const announceError = React.useCallback((message: string) => {
    manager.announce({ message, priority: 'assertive' })
  }, [manager])

  const announceSuccess = React.useCallback((message: string) => {
    manager.announce({ message, priority: 'polite' })
  }, [manager])

  const announceStatus = React.useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    manager.announce({ message, priority, clear: true, timeout: 2000 })
  }, [manager])

  return {
    announce,
    announceError,
    announceSuccess,
    announceStatus
  }
}

/**
 * Component for screen reader announcements
 */
export function ScreenReaderAnnouncer() {
  const manager = React.useMemo(() => AriaLabelManager.getInstance(), [])

  React.useEffect(() => {
    return () => {
      manager.destroy()
    }
  }, [manager])

  return null // This component doesn't render anything
}

/**
 * Higher-order component for ARIA optimization
 */
export function withAriaOptimization<P extends object>(
  Component: React.ComponentType<P>,
  ariaOptions: AriaLabelOptions
) {
  return React.forwardRef<any, P>((props, ref) => {
    const ariaAttributes = useAriaLabels(ariaOptions)
    
    return React.createElement(Component, {
      ...props,
      ...ariaAttributes,
      ref
    })
  })
}

/**
 * Utility functions for common ARIA patterns
 */
export const AriaPatterns = {
  /**
   * Create accessible button attributes
   */
  button: (label: string, pressed?: boolean, disabled?: boolean) => ({
    role: 'button',
    'aria-label': label,
    'aria-pressed': pressed,
    'aria-disabled': disabled,
    tabIndex: disabled ? -1 : 0
  }),

  /**
   * Create accessible link attributes
   */
  link: (label: string, href?: string, current?: boolean) => ({
    role: 'link',
    'aria-label': label,
    href,
    'aria-current': current ? 'page' : undefined,
    tabIndex: href ? 0 : -1
  }),

  /**
   * Create accessible input attributes
   */
  input: (label: string, required?: boolean, invalid?: boolean, errorMessage?: string) => ({
    'aria-label': label,
    'aria-required': required,
    'aria-invalid': invalid,
    'aria-describedby': errorMessage ? `error-${label}` : undefined,
    'aria-errormessage': errorMessage
  }),

  /**
   * Create accessible menu attributes
   */
  menu: (label: string, expanded?: boolean) => ({
    role: 'menu',
    'aria-label': label,
    'aria-expanded': expanded,
    'aria-orientation': 'vertical'
  }),

  /**
   * Create accessible listbox attributes
   */
  listbox: (label: string, multiSelect?: boolean, size?: number) => ({
    role: 'listbox',
    'aria-label': label,
    'aria-multiselectable': multiSelect,
    'aria-orientation': 'vertical',
    'aria-size': size
  }),

  /**
   * Create accessible tablist attributes
   */
  tablist: (label: string) => ({
    role: 'tablist',
    'aria-label': label,
    'aria-orientation': 'horizontal'
  }),

  /**
   * Create accessible tab attributes
   */
  tab: (label: string, selected?: boolean, controls?: string) => ({
    role: 'tab',
    'aria-label': label,
    'aria-selected': selected,
    'aria-controls': controls,
    tabIndex: selected ? 0 : -1
  }),

  /**
   * Create accessible table attributes
   */
  table: (label: string) => ({
    role: 'table',
    'aria-label': label,
    'aria-rowcount': undefined // Will be set dynamically
  }),

  /**
   * Create accessible dialog attributes
   */
  dialog: (label: string, modal: boolean = true) => ({
    role: 'dialog',
    'aria-label': label,
    'aria-modal': modal,
    'aria-describedby': 'dialog-description'
  }),

  /**
   * Create accessible progressbar attributes
   */
  progressbar: (label: string, value: number, max: number = 100) => ({
    role: 'progressbar',
    'aria-label': label,
    'aria-valuenow': value.toString(),
    'aria-valuemin': '0',
    'aria-valuemax': max.toString()
  }),

  /**
   * Create accessible slider attributes
   */
  slider: (label: string, value: number, min: number = 0, max: number = 100) => ({
    role: 'slider',
    'aria-label': label,
    'aria-valuenow': value.toString(),
    'aria-valuemin': min.toString(),
    'aria-valuemax': max.toString(),
    'aria-orientation': 'horizontal'
  }),

  /**
   * Create accessible tooltip attributes
   */
  tooltip: (content: string, id: string) => ({
    role: 'tooltip',
    'aria-label': content,
    id
  }),

  /**
   * Create accessible live region attributes
   */
  liveRegion: (polite: boolean = true, atomic: boolean = true) => ({
    'aria-live': polite ? 'polite' : 'assertive',
    'aria-atomic': atomic.toString(),
    'aria-relevant': 'additions text'
  })
}

/**
 * Utility function to announce page changes
 */
export function announcePageChange(pageTitle: string, manager?: AriaLabelManager) {
  const ariaManager = manager || AriaLabelManager.getInstance()
  ariaManager.announce({
    message: `Navigated to ${pageTitle} page`,
    priority: 'polite',
    clear: true,
    timeout: 1000
  })
}

/**
 * Utility function to announce form validation errors
 */
export function announceFormErrors(errors: string[], manager?: AriaLabelManager) {
  const ariaManager = manager || AriaLabelManager.getInstance()
  
  if (errors.length > 0) {
    const errorMessage = `Form has ${errors.length} error${errors.length > 1 ? 's' : ''}: ${errors.join(', ')}`
    ariaManager.announce({
      message: errorMessage,
      priority: 'assertive',
      clear: true,
      timeout: 3000
    })
  }
}

/**
 * Utility function to announce loading states
 */
export function announceLoadingState(isLoading: boolean, context?: string, manager?: AriaLabelManager) {
  const ariaManager = manager || AriaLabelManager.getInstance()
  
  if (isLoading) {
    const message = context ? `Loading ${context}` : 'Loading'
    ariaManager.announce({
      message,
      priority: 'polite'
    })
  } else {
    const message = context ? `Finished loading ${context}` : 'Finished loading'
    ariaManager.announce({
      message,
      priority: 'polite',
      clear: true,
      timeout: 1000
    })
  }
}

/**
 * Utility function to create accessible landmarks
 */
export function createLandmark(role: string, label?: string): Record<string, string> {
  const attributes: Record<string, string> = { role }
  
  if (label) {
    attributes['aria-label'] = label
  }
  
  return attributes
}

/**
 * Utility function to validate ARIA implementation
 */
export function validateAriaImplementation(element: HTMLElement): {
  isValid: boolean
  errors: string[]
  warnings: string[]
} {
  const errors: string[] = []
  const warnings: string[] = []

  // Check for required ARIA attributes
  const role = element.getAttribute('role')
  
  if (!role && ['button', 'link', 'input', 'select', 'textarea'].includes(element.tagName.toLowerCase())) {
    warnings.push('Consider adding explicit role for better screen reader support')
  }

  // Check for aria-label on interactive elements without text content
  if (['button', 'link'].includes(element.tagName.toLowerCase()) && 
      !element.textContent?.trim() && 
      !element.getAttribute('aria-label') &&
      !element.getAttribute('aria-labelledby')) {
    errors.push('Interactive element without accessible name')
  }

  // Check for proper aria-expanded usage
  if (element.hasAttribute('aria-expanded') && 
      !['button', 'menu', 'menuitem', 'toolbar'].includes(element.getAttribute('role') || '')) {
    warnings.push('aria-expanded should only be used on appropriate roles')
  }

  // Check for aria-hidden on focusable elements
  if (element.hasAttribute('aria-hidden') && 
      element.getAttribute('tabindex') !== '-1') {
    errors.push('Focusable element should not have aria-hidden')
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  }
}