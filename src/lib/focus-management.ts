/**
 * Focus Management System
 * Provides comprehensive focus management for modals, dialogs, and dynamic content
 */

import React from 'react'
import { getFocusableElements, isFocusable } from './keyboard-navigation'

export interface FocusTrapOptions {
  /** Initial element to focus */
  initialFocus?: HTMLElement
  /** Element to restore focus to on close */
  restoreFocus?: HTMLElement
  /** Prevent focus from leaving the container */
  trapFocus?: boolean
  /** Custom escape handler */
  onEscape?: () => void
  /** Custom focus change handler */
  onFocusChange?: (element: HTMLElement) => void
}

export interface FocusRegion {
  /** Container element */
  container: HTMLElement
  /** Focusable elements within the region */
  elements: HTMLElement[]
  /** Current focused element */
  currentElement: HTMLElement | null
  /** Previous active element before region was activated */
  previousActiveElement: HTMLElement | null
}

/**
 * Focus Trap Manager
 * Manages focus within a container (modals, dialogs, etc.)
 */
export class FocusTrap {
  private container: HTMLElement
  private options: Required<FocusTrapOptions>
  private previousActiveElement: HTMLElement | null = null
  private isActive = false
  private keydownHandler: (event: KeyboardEvent) => void
  private focusinHandler: (event: FocusEvent) => void

  constructor(container: HTMLElement, options: FocusTrapOptions = {}) {
    this.container = container
    this.options = {
      initialFocus: options.initialFocus || null,
      restoreFocus: options.restoreFocus || null,
      trapFocus: options.trapFocus !== false,
      onEscape: options.onEscape || (() => {}),
      onFocusChange: options.onFocusChange || (() => {}),
      ...options
    }

    this.keydownHandler = this.handleKeyDown.bind(this)
    this.focusinHandler = this.handleFocusIn.bind(this)
  }

  /**
   * Activate the focus trap
   */
  activate() {
    if (this.isActive) return

    // Store the currently active element
    this.previousActiveElement = document.activeElement as HTMLElement

    // Set up event listeners
    if (this.options.trapFocus) {
      document.addEventListener('keydown', this.keydownHandler)
      this.container.addEventListener('focusin', this.focusinHandler)
    }

    // Focus initial element
    this.focusInitialElement()

    this.isActive = true
  }

  /**
   * Deactivate the focus trap
   */
  deactivate() {
    if (!this.isActive) return

    // Remove event listeners
    if (this.options.trapFocus) {
      document.removeEventListener('keydown', this.keydownHandler)
      this.container.removeEventListener('focusin', this.focusinHandler)
    }

    // Restore focus
    this.restoreFocus()

    this.isActive = false
  }

  /**
   * Focus the initial element
   */
  private focusInitialElement() {
    let elementToFocus: HTMLElement | null = null

    // Priority order for initial focus
    if (this.options.initialFocus) {
      elementToFocus = this.options.initialFocus
    } else {
      // Try to find the first focusable element
      const focusableElements = getFocusableElements(this.container)
      elementToFocus = focusableElements[0] || null
    }

    if (elementToFocus) {
      elementToFocus.focus()
      this.options.onFocusChange(elementToFocus)
    }
  }

  /**
   * Restore focus to the previous element
   */
  private restoreFocus() {
    let elementToFocus: HTMLElement | null = null

    if (this.options.restoreFocus) {
      elementToFocus = this.options.restoreFocus
    } else if (this.previousActiveElement && isFocusable(this.previousActiveElement)) {
      elementToFocus = this.previousActiveElement
    }

    if (elementToFocus) {
      // Use setTimeout to ensure focus restoration happens after DOM updates
      setTimeout(() => {
        elementToFocus.focus()
        this.options.onFocusChange(elementToFocus)
      }, 0)
    }
  }

  /**
   * Handle keyboard events for focus trapping
   */
  private handleKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Tab') return

    const focusableElements = getFocusableElements(this.container)
    if (focusableElements.length === 0) return

    const currentElement = document.activeElement as HTMLElement
    const currentIndex = focusableElements.indexOf(currentElement)

    if (event.shiftKey) {
      // Shift + Tab: move to previous element
      if (currentIndex <= 0) {
        event.preventDefault()
        focusableElements[focusableElements.length - 1].focus()
      }
    } else {
      // Tab: move to next element
      if (currentIndex >= focusableElements.length - 1 || currentIndex === -1) {
        event.preventDefault()
        focusableElements[0].focus()
      }
    }
  }

  /**
   * Handle focus events within the container
   */
  private handleFocusIn(event: FocusEvent) {
    const target = event.target as HTMLElement
    
    // Check if focus is outside the container
    if (!this.container.contains(target)) {
      // Redirect focus back into the container
      const focusableElements = getFocusableElements(this.container)
      if (focusableElements.length > 0) {
        event.preventDefault()
        focusableElements[0].focus()
      }
    } else {
      this.options.onFocusChange(target)
    }
  }

  /**
   * Check if the focus trap is active
   */
  isTrapActive(): boolean {
    return this.isActive
  }

  /**
   * Update the container element
   */
  updateContainer(newContainer: HTMLElement) {
    if (this.isActive) {
      this.deactivate()
      this.container = newContainer
      this.activate()
    } else {
      this.container = newContainer
    }
  }
}

/**
 * Focus Region Manager
 * Manages multiple focus regions for complex UI patterns
 */
export class FocusRegionManager {
  private regions: Map<string, FocusRegion> = new Map()
  private activeRegion: string | null = null

  /**
   * Create a new focus region
   */
  createRegion(id: string, container: HTMLElement): FocusRegion {
    const elements = getFocusableElements(container)
    const region: FocusRegion = {
      container,
      elements,
      currentElement: null,
      previousActiveElement: null
    }

    this.regions.set(id, region)
    return region
  }

  /**
   * Activate a focus region
   */
  activateRegion(id: string, initialFocus?: HTMLElement) {
    const region = this.regions.get(id)
    if (!region) return

    // Store current active element
    region.previousActiveElement = document.activeElement as HTMLElement

    // Set up focus trap for the region
    const trap = new FocusTrap(region.container, {
      initialFocus: initialFocus,
      trapFocus: true,
      onFocusChange: (element) => {
        region.currentElement = element
      }
    })

    trap.activate()
    this.activeRegion = id

    return trap
  }

  /**
   * Deactivate the current focus region
   */
  deactivateRegion(id: string) {
    const region = this.regions.get(id)
    if (!region || this.activeRegion !== id) return

    // Restore focus to previous element
    if (region.previousActiveElement && isFocusable(region.previousActiveElement)) {
      region.previousActiveElement.focus()
    }

    region.currentElement = null
    this.activeRegion = null
  }

  /**
   * Get the currently active region
   */
  getActiveRegion(): string | null {
    return this.activeRegion
  }

  /**
   * Remove a focus region
   */
  removeRegion(id: string) {
    if (this.activeRegion === id) {
      this.deactivateRegion(id)
    }
    this.regions.delete(id)
  }

  /**
   * Get all regions
   */
  getRegions(): Map<string, FocusRegion> {
    return new Map(this.regions)
  }
}

/**
 * React Hook for focus management
 */
export function useFocusManagement(
  containerRef: React.RefObject<HTMLElement>,
  options: FocusTrapOptions = {},
  isActive: boolean = true
) {
  const focusTrapRef = React.useRef<FocusTrap | null>(null)

  React.useEffect(() => {
    if (containerRef.current && isActive) {
      const trap = new FocusTrap(containerRef.current, options)
      focusTrapRef.current = trap
      trap.activate()

      return () => {
        trap.deactivate()
      }
    }
  }, [containerRef.current, isActive])

  React.useEffect(() => {
    if (focusTrapRef.current) {
      if (isActive) {
        focusTrapRef.current.activate()
      } else {
        focusTrapRef.current.deactivate()
      }
    }
  }, [isActive])

  return focusTrapRef.current
}

/**
 * React Hook for managing focus regions
 */
export function useFocusRegion(regionId: string) {
  const containerRef = React.useRef<HTMLElement>(null)
  const regionManagerRef = React.useRef<FocusRegionManager | null>(null)
  const [isActive, setIsActive] = React.useState(false)

  React.useEffect(() => {
    if (!regionManagerRef.current) {
      regionManagerRef.current = new FocusRegionManager()
    }
  }, [])

  React.useEffect(() => {
    if (containerRef.current && regionManagerRef.current) {
      regionManagerRef.current.createRegion(regionId, containerRef.current)
    }
  }, [containerRef.current, regionId])

  const activateRegion = React.useCallback((initialFocus?: HTMLElement) => {
    if (regionManagerRef.current && containerRef.current) {
      const trap = regionManagerRef.current.activateRegion(regionId, initialFocus)
      setIsActive(true)
      return trap
    }
  }, [regionId])

  const deactivateRegion = React.useCallback(() => {
    if (regionManagerRef.current) {
      regionManagerRef.current.deactivateRegion(regionId)
      setIsActive(false)
    }
  }, [regionId])

  return {
    containerRef,
    isActive,
    activateRegion,
    deactivateRegion
  }
}

/**
 * Utility function to manage focus for dynamic content
 */
export function manageDynamicFocus(
  container: HTMLElement,
  options: {
    /** Focus first new element when content is added */
    focusNewContent?: boolean
    /** Announce content changes to screen readers */
    announceChanges?: boolean
  } = {}
) {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        // Check if any focusable elements were added
        const newFocusableElements: HTMLElement[] = []
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const element = node as HTMLElement
            if (isFocusable(element)) {
              newFocusableElements.push(element)
            } else {
              // Check descendants
              const descendants = getFocusableElements(element)
              newFocusableElements.push(...descendants)
            }
          }
        })

        // Focus first new element if requested
        if (options.focusNewContent && newFocusableElements.length > 0) {
          setTimeout(() => {
            newFocusableElements[0].focus()
          }, 0)
        }

        // Announce changes to screen readers if requested
        if (options.announceChanges) {
          const announcement = document.createElement('div')
          announcement.setAttribute('role', 'status')
          announcement.setAttribute('aria-live', 'polite')
          announcement.className = 'sr-only'
          announcement.textContent = 'Content updated'
          document.body.appendChild(announcement)
          
          setTimeout(() => {
            document.body.removeChild(announcement)
          }, 1000)
        }
      }
    })
  })

  observer.observe(container, {
    childList: true,
    subtree: true
  })

  return () => {
    observer.disconnect()
  }
}

/**
 * Utility function to create a skip link
 */
export function createSkipLink(
  href: string,
  text: string,
  options: {
    /** Custom class name */
    className?: string
    /** Target element ID */
    targetId?: string
  } = {}
): HTMLAnchorElement {
  const link = document.createElement('a')
  link.href = href
  link.textContent = text
  link.className = options.className || 'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md'
  
  if (options.targetId) {
    link.setAttribute('data-target', options.targetId)
  }

  // Add click handler to focus target element
  link.addEventListener('click', (event) => {
    event.preventDefault()
    const targetId = href.replace('#', '') || options.targetId
    if (targetId) {
      const target = document.getElementById(targetId)
      if (target) {
        target.focus()
        target.scrollIntoView({ behavior: 'smooth' })
      }
    }
  })

  return link
}

/**
 * Global focus management utilities
 */
export const FocusUtils = {
  /**
   * Get the currently focused element
   */
  getCurrentFocus(): HTMLElement | null {
    return document.activeElement as HTMLElement
  },

  /**
   * Check if an element can receive focus
   */
  isFocusable,

  /**
   * Get all focusable elements within a container
   */
  getFocusableElements,

  /**
   * Focus an element with error handling
   */
  safeFocus(element: HTMLElement | null): boolean {
    if (!element || !isFocusable(element)) return false

    try {
      element.focus()
      return document.activeElement === element
    } catch (error) {
      console.warn('Failed to focus element:', error)
      return false
    }
  },

  /**
   * Create a focus trap for modals and dialogs
   */
  createFocusTrap: (container: HTMLElement, options?: FocusTrapOptions) => 
    new FocusTrap(container, options),

  /**
   * Create a focus region manager
   */
  createRegionManager: () => new FocusRegionManager()
}