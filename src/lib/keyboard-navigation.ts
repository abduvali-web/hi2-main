/**
 * Enhanced Keyboard Navigation Utilities
 * Provides comprehensive keyboard navigation support for all interactive components
 */

import React from 'react'

export interface KeyboardNavigationOptions {
  /** Enable arrow key navigation */
  arrowKeys?: boolean
  /** Enable Home/End key navigation */
  homeEndKeys?: boolean
  /** Enable Page Up/Down navigation */
  pageKeys?: boolean
  /** Enable Enter/Space activation */
  activationKeys?: boolean
  /** Enable Escape key handling */
  escapeKey?: boolean
  /** Custom key handlers */
  customHandlers?: Record<string, (event: KeyboardEvent) => void>
  /** Orientation for arrow key navigation */
  orientation?: 'horizontal' | 'vertical' | 'both'
  /** Wrap navigation (circular) */
  wrap?: boolean
}

export interface FocusableElement extends HTMLElement {
  /** Current index in navigation order */
  _navIndex?: number
  /** Whether element is currently focused */
  _isFocused?: boolean
}

/**
 * Enhanced keyboard navigation manager
 */
export class KeyboardNavigationManager {
  private container: HTMLElement
  private options: Required<KeyboardNavigationOptions>
  private focusableElements: FocusableElement[] = []
  private currentIndex = 0
  private isActive = false

  constructor(container: HTMLElement, options: KeyboardNavigationOptions = {}) {
    this.container = container
    this.options = {
      arrowKeys: options.arrowKeys ?? true,
      homeEndKeys: options.homeEndKeys ?? true,
      pageKeys: options.pageKeys ?? false,
      activationKeys: options.activationKeys ?? true,
      escapeKey: options.escapeKey ?? true,
      customHandlers: options.customHandlers ?? {},
      orientation: options.orientation ?? 'both',
      wrap: options.wrap ?? true,
      ...options
    }

    this.init()
  }

  private init() {
    this.updateFocusableElements()
    this.bindEvents()
    this.isActive = true
  }

  /**
   * Update the list of focusable elements
   */
  private updateFocusableElements() {
    const selector = [
      'button:not([disabled])',
      'a[href]',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]',
      'summary',
      'audio[controls]',
      'video[controls]',
      '[role="button"]:not([disabled])',
      '[role="link"]',
      '[role="menuitem"]',
      '[role="option"]',
      '[role="tab"]',
      '[role="treeitem"]'
    ].join(', ')

    this.focusableElements = Array.from(
      this.container.querySelectorAll<FocusableElement>(selector)
    ).filter(el => {
      // Filter out hidden elements
      const style = window.getComputedStyle(el)
      return style.display !== 'none' && 
             style.visibility !== 'hidden' && 
             !el.hasAttribute('hidden') &&
             el.offsetParent !== null
    })

    // Add navigation indices
    this.focusableElements.forEach((el, index) => {
      el._navIndex = index
    })
  }

  /**
   * Bind keyboard events
   */
  private bindEvents() {
    this.container.addEventListener('keydown', this.handleKeyDown.bind(this))
    this.container.addEventListener('focusin', this.handleFocusIn.bind(this))
    
    // Update focusable elements when DOM changes
    const observer = new MutationObserver(() => {
      this.updateFocusableElements()
    })
    
    observer.observe(this.container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'hidden', 'tabindex', 'aria-disabled']
    })
  }

  /**
   * Handle keyboard events
   */
  private handleKeyDown(event: KeyboardEvent) {
    if (!this.isActive) return

    const { key } = event

    // Check for custom handlers first
    if (this.options.customHandlers[key]) {
      this.options.customHandlers[key](event)
      return
    }

    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp':
      case 'ArrowLeft':
      case 'ArrowRight':
        if (this.options.arrowKeys) {
          this.handleArrowKey(event)
        }
        break

      case 'Home':
      case 'End':
        if (this.options.homeEndKeys) {
          this.handleHomeEndKey(event)
        }
        break

      case 'PageUp':
      case 'PageDown':
        if (this.options.pageKeys) {
          this.handlePageKey(event)
        }
        break

      case 'Enter':
      case ' ':
        if (this.options.activationKeys) {
          this.handleActivationKey(event)
        }
        break

      case 'Escape':
        if (this.options.escapeKey) {
          this.handleEscapeKey(event)
        }
        break

      case 'Tab':
        // Let Tab key handle normal navigation
        break

      default:
        // Don't prevent default for unknown keys
        return
    }
  }

  /**
   * Handle arrow key navigation
   */
  private handleArrowKey(event: KeyboardEvent) {
    event.preventDefault()

    const isVertical = ['ArrowDown', 'ArrowUp'].includes(event.key)
    const isHorizontal = ['ArrowLeft', 'ArrowRight'].includes(event.key)

    // Skip if orientation doesn't match
    if (
      (this.options.orientation === 'vertical' && isHorizontal) ||
      (this.options.orientation === 'horizontal' && isVertical)
    ) {
      return
    }

    const direction = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1
    this.navigate(direction)
  }

  /**
   * Handle Home/End key navigation
   */
  private handleHomeEndKey(event: KeyboardEvent) {
    event.preventDefault()

    if (event.key === 'Home') {
      this.navigateToIndex(0)
    } else {
      this.navigateToIndex(this.focusableElements.length - 1)
    }
  }

  /**
   * Handle Page Up/Down navigation
   */
  private handlePageKey(event: KeyboardEvent) {
    event.preventDefault()

    const pageSize = Math.max(1, Math.floor(this.focusableElements.length / 4))
    const direction = event.key === 'PageDown' ? pageSize : -pageSize
    this.navigate(direction)
  }

  /**
   * Handle activation keys (Enter/Space)
   */
  private handleActivationKey(event: KeyboardEvent) {
    const target = event.target as FocusableElement
    
    // Don't activate on input elements that need typing
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      return
    }

    // Prevent default for space key to avoid scrolling
    if (event.key === ' ') {
      event.preventDefault()
    }

    // Trigger click event
    target.click()
  }

  /**
   * Handle Escape key
   */
  private handleEscapeKey(event: KeyboardEvent) {
    event.preventDefault()
    
    // Dispatch custom escape event
    this.container.dispatchEvent(new CustomEvent('keyboardEscape', {
      detail: { element: event.target }
    }))
  }

  /**
   * Navigate to next/previous element
   */
  private navigate(direction: number) {
    if (this.focusableElements.length === 0) return

    let newIndex = this.currentIndex + direction

    if (this.options.wrap) {
      // Wrap around
      if (newIndex < 0) {
        newIndex = this.focusableElements.length - 1
      } else if (newIndex >= this.focusableElements.length) {
        newIndex = 0
      }
    } else {
      // Clamp to bounds
      newIndex = Math.max(0, Math.min(this.focusableElements.length - 1, newIndex))
    }

    this.navigateToIndex(newIndex)
  }

  /**
   * Navigate to specific index
   */
  private navigateToIndex(index: number) {
    if (index < 0 || index >= this.focusableElements.length) return

    const element = this.focusableElements[index]
    if (element) {
      element.focus()
      this.currentIndex = index
    }
  }

  /**
   * Handle focus in events
   */
  private handleFocusIn(event: FocusEvent) {
    const target = event.target as FocusableElement
    const index = this.focusableElements.indexOf(target)
    
    if (index !== -1) {
      this.currentIndex = index
      
      // Update focus state
      this.focusableElements.forEach(el => {
        el._isFocused = el === target
      })
    }
  }

  /**
   * Get current focused element
   */
  getCurrentElement(): FocusableElement | null {
    return this.focusableElements[this.currentIndex] || null
  }

  /**
   * Focus first element
   */
  focusFirst() {
    this.navigateToIndex(0)
  }

  /**
   * Focus last element
   */
  focusLast() {
    this.navigateToIndex(this.focusableElements.length - 1)
  }

  /**
   * Enable keyboard navigation
   */
  enable() {
    this.isActive = true
  }

  /**
   * Disable keyboard navigation
   */
  disable() {
    this.isActive = false
  }

  /**
   * Destroy the navigation manager
   */
  destroy() {
    this.isActive = false
    this.container.removeEventListener('keydown', this.handleKeyDown.bind(this))
    this.container.removeEventListener('focusin', this.handleFocusIn.bind(this))
  }
}

/**
 * Hook for React components to use keyboard navigation
 */
export function useKeyboardNavigation(
  containerRef: React.RefObject<HTMLElement>,
  options: KeyboardNavigationOptions = {}
) {
  const [manager, setManager] = React.useState<KeyboardNavigationManager | null>(null)

  React.useEffect(() => {
    if (containerRef.current) {
      const navManager = new KeyboardNavigationManager(containerRef.current, options)
      setManager(navManager)

      return () => {
        navManager.destroy()
      }
    }
  }, [containerRef.current])

  return manager
}

/**
 * Utility function to trap focus within a container (for modals, dialogs)
 */
export function trapFocus(container: HTMLElement) {
  const focusableElements = container.querySelectorAll<FocusableElement>(
    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )

  if (focusableElements.length === 0) return

  const firstElement = focusableElements[0]
  const lastElement = focusableElements[focusableElements.length - 1]

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return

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
  }

  container.addEventListener('keydown', handleKeyDown)
  firstElement.focus()

  return () => {
    container.removeEventListener('keydown', handleKeyDown)
  }
}

/**
 * Utility function to restore focus to previous element
 */
export function restoreFocus(previousElement: HTMLElement | null) {
  if (previousElement && typeof previousElement.focus === 'function') {
    previousElement.focus()
  }
}

/**
 * Check if element is focusable
 */
export function isFocusable(element: HTMLElement): boolean {
  const selector = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    '[contenteditable="true"]',
    'summary',
    'audio[controls]',
    'video[controls]',
    '[role="button"]:not([disabled])',
    '[role="link"]',
    '[role="menuitem"]',
    '[role="option"]',
    '[role="tab"]',
    '[role="treeitem"]'
  ].join(', ')

  const style = window.getComputedStyle(element)
  return element.matches(selector) && 
         style.display !== 'none' && 
         style.visibility !== 'hidden' && 
         !element.hasAttribute('hidden') &&
         element.offsetParent !== null
}

/**
 * Get all focusable elements within a container
 */
export function getFocusableElements(container: HTMLElement): FocusableElement[] {
  const selector = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    '[contenteditable="true"]',
    'summary',
    'audio[controls]',
    'video[controls]',
    '[role="button"]:not([disabled])',
    '[role="link"]',
    '[role="menuitem"]',
    '[role="option"]',
    '[role="tab"]',
    '[role="treeitem"]'
  ].join(', ')

  return Array.from(container.querySelectorAll<FocusableElement>(selector))
    .filter(el => {
      const style = window.getComputedStyle(el)
      return style.display !== 'none' && 
             style.visibility !== 'hidden' && 
             !el.hasAttribute('hidden') &&
             el.offsetParent !== null
    })
}