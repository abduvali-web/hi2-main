/**
 * Micro-interactions and Smooth Transitions
 * Provides comprehensive animation and interaction utilities for enhanced UX
 */

import React from 'react'

export interface TransitionConfig {
  /** Transition duration in ms */
  duration?: number
  /** Transition easing function */
  easing?: string
  /** Transition delay in ms */
  delay?: number
  /** Fill mode for transitions */
  fill?: 'forwards' | 'backwards' | 'both' | 'none'
}

export interface AnimationConfig {
  /** Animation duration in ms */
  duration?: number
  /** Animation easing function */
  easing?: string
  /** Animation delay in ms */
  delay?: number
  /** Number of iterations */
  iterations?: number
  /** Animation direction */
  direction?: 'normal' | 'reverse' | 'alternate'
}

export interface GestureConfig {
  /** Swipe threshold in pixels */
  swipeThreshold?: number
  /** Swipe velocity threshold */
  swipeVelocity?: number
  /** Long press delay in ms */
  longPressDelay?: number
  /** Double tap delay in ms */
  doubleTapDelay?: number
  /** Pinch zoom sensitivity */
  pinchSensitivity?: number
}

/**
 * Transition Manager
 * Manages CSS transitions and animations
 */
export class TransitionManager {
  private static instance: TransitionManager
  private activeTransitions: Map<string, AbortController> = new Map()

  static getInstance(): TransitionManager {
    if (!TransitionManager.instance) {
      TransitionManager.instance = new TransitionManager()
    }
    return TransitionManager.instance
  }

  private constructor() {
    this.setupGlobalStyles()
  this.setupReducedMotion()
  }

  /**
   * Setup global styles for transitions
   */
  private setupGlobalStyles() {
    const style = document.createElement('style')
    style.textContent = `
      * {
        transition-property: transform, opacity;
        transition-duration: 0.3s;
        transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
      }
      
      .fade-in {
        opacity: 0;
        transform: translateY(20px);
      }
      
      .fade-in-active {
        opacity: 1;
        transform: translateY(0);
      }
      
      .slide-up {
        transform: translateY(-100%);
      }
      
      .slide-up-active {
        transform: translateY(0);
      }
      
      .scale-in {
        transform: scale(0.95);
        opacity: 0;
      }
      
      .scale-in-active {
        transform: scale(1);
        opacity: 1;
      }
      
      .bounce-in {
        animation: bounce-in 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
      }
      
      .bounce-in-active {
        animation: bounce-in-active 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
      }
      
      @keyframes bounce-in {
        0% {
          transform: scale(0.3);
          opacity: 0;
        }
        
        20% {
          transform: scale(1.05);
        }
        
        40% {
          transform: scale(0.9);
        }
        
        60% {
          transform: scale(0.95);
        }
        
        80% {
          transform: scale(1);
          opacity: 1;
        }
      }
      
      @keyframes bounce-in-active {
        0% {
          transform: scale(0.95);
          opacity: 1;
        }
        
        20% {
          transform: scale(0.9);
        }
        
        40% {
          transform: scale(1.05);
        }
        
        60% {
          transform: scale(1);
          opacity: 1;
        }
        
        80% {
          transform: scale(1);
          opacity: 0;
        }
      }
    `
    document.head.appendChild(style)
  }

  /**
   * Setup reduced motion support
   */
  private setupReducedMotion() {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    
    if (mediaQuery.matches) {
      const style = document.createElement('style')
      style.textContent = `
        * {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      `
      document.head.appendChild(style)
    }
  }

  /**
   * Add transition to element
   */
  addTransition(element: HTMLElement, className: string, config: TransitionConfig = {}): AbortController {
    const controller = new AbortController()
    const { duration = 300, easing = 'ease-in-out', delay = 0, fill = 'forwards' } = config
    
    element.style.transition = `all ${duration}ms ${easing} ${delay}ms`
    element.style.transitionFillMode = fill
    
    // Add transition class
    element.classList.add(className)
    
    // Trigger reflow
    element.offsetHeight
    
    // Remove transition after completion
    setTimeout(() => {
      element.classList.remove(className)
      element.style.transition = ''
      element.style.transitionFillMode = ''
    }, duration)
    
    return controller
  }

  /**
   * Remove transition from element
   */
  removeTransition(element: HTMLElement, className: string): void {
    element.classList.remove(className)
    element.style.transition = ''
    element.style.transitionFillMode = ''
  }

  /**
   * Animate element
   */
  animate(element: HTMLElement, className: string, config: AnimationConfig = {}): void {
    const { duration = 600, easing = 'ease-in-out', delay = 0, iterations = 1, direction = 'normal' } = config
    
    element.style.animation = `${duration}ms ${easing} ${delay}ms ${iterations} ${direction}`
    
    // Add animation class
    element.classList.add(className)
    
    // Trigger reflow
    element.offsetHeight
    
    // Remove animation after completion
    setTimeout(() => {
      element.classList.remove(className)
      element.style.animation = ''
    }, duration)
  }

  /**
   * Create ripple effect
   */
  createRipple(event: React.MouseEvent, element: HTMLElement): void {
    const rect = element.getBoundingClientRect()
    const ripple = document.createElement('span')
    
    const size = Math.max(rect.width, rect.height)
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    
    ripple.style.width = `${size}px`
    ripple.style.height = `${size}px`
    ripple.style.left = `${x}px`
    ripple.style.top = `${y}px`
    
    ripple.className = 'ripple-effect'
    ripple.style.transform = 'translate(-50%, -50%)'
    ripple.style.borderRadius = '50%'
    ripple.style.backgroundColor = 'rgba(255, 255, 255, 0.3)'
    ripple.style.animation = 'ripple-animation 0.6s ease-out'
    ripple.style.pointerEvents = 'none'
    
    element.appendChild(ripple)
    
    setTimeout(() => {
      ripple.style.opacity = '0'
      setTimeout(() => {
        element.removeChild(ripple)
      }, 600)
    }, 0)
  }

  /**
   * Destroy the transition manager
   */
  destroy() {
    this.activeTransitions.forEach(controller => controller.abort())
    this.activeTransitions.clear()
  }
}

/**
 * Gesture Manager
 * Handles touch gestures and mouse interactions
 */
export class GestureManager {
  private static instance: GestureManager
  private gestureConfig: Required<GestureConfig>
  private callbacks: Map<string, Function[]> = new Map()

  static getInstance(): GestureManager {
    if (!GestureManager.instance) {
      GestureManager.instance = new GestureManager()
    }
    return GestureManager.instance
  }

  private constructor(config: GestureConfig = {}) {
    this.gestureConfig = { ...config }
    this.setupEventListeners()
  }

  /**
   * Setup event listeners for gestures
   */
  private setupEventListeners() {
    let startX = 0
    let startY = 0
    let startTime = 0
    let longPressTimer: NodeJS.Timeout | null = null
    let lastTapTime = 0

    document.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false })
    document.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false })
    document.addEventListener('touchend', this.handleTouchEnd.bind(this), { passive: false })
    document.addEventListener('mousedown', this.handleMouseDown.bind(this))
    document.addEventListener('mousemove', this.handleMouseMove.bind(this))
    document.addEventListener('mouseup', this.handleMouseUp.bind(this))
  }

  /**
   * Handle touch start
   */
  private handleTouchStart(event: TouchEvent) {
    if (event.touches.length !== 1) return
    
    const touch = event.touches[0]
    startX = touch.clientX
    startY = touch.clientY
    startTime = Date.now()
    
    // Reset long press timer
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer)
    }
    
    // Start long press timer
    this.longPressTimer = setTimeout(() => {
      this.triggerCallback('longpress', {
        x: touch.clientX,
        y: touch.clientY,
        target: event.target
      })
    }, this.gestureConfig.longPressDelay || 500)
  }

  /**
   * Handle touch move
   */
  private handleTouchMove(event: TouchEvent) {
    if (event.touches.length !== 1) return
    
    const touch = event.touches[0]
    const deltaX = touch.clientX - startX
    const deltaY = touch.clientY - startY
    
    // Check for swipe gesture
    if (Math.abs(deltaX) > (this.gestureConfig.swipeThreshold || 50)) {
      const velocity = Math.abs(deltaX) / (Date.now() - startTime)
      
      if (velocity > (this.gestureConfig.swipeVelocity || 0.3)) {
        const direction = deltaX > 0 ? 'right' : 'left'
        this.triggerCallback('swipe', {
          direction,
          velocity,
          deltaX,
          deltaY,
          target: event.target
        })
      }
    }
  }

  /**
   * Handle touch end
   */
  private handleTouchEnd(event: TouchEvent) {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer)
      this.longPressTimer = null
    }
    
    const touch = event.changedTouches[0]
    const endX = touch.clientX
    const endY = touch.clientY
    const deltaX = endX - startX
    const deltaY = endY - startY
    const deltaTime = Date.now() - startTime
    
    // Check for tap gesture
    if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10 && deltaTime < 200) {
      const now = Date.now()
      const timeSinceLastTap = now - lastTapTime
      
      if (timeSinceLastTap < (this.gestureConfig.doubleTapDelay || 300)) {
        this.triggerCallback('tap', {
          x: endX,
          y: endY,
          target: event.target
        })
        lastTapTime = now
      } else {
        this.triggerCallback('touch', {
          x: endX,
          y: endY,
          target: event.target
        })
      }
    }
  }

  /**
   * Handle mouse down
   */
  private handleMouseDown(event: MouseEvent) {
    startX = event.clientX
    startY = event.clientY
    startTime = Date.now()
  }

  /**
   * Handle mouse move
   */
  private handleMouseMove(event: MouseEvent) {
    // Similar to touch move for desktop
    const deltaX = event.clientX - startX
    const deltaY = event.clientY - startY
    
    if (Math.abs(deltaX) > (this.gestureConfig.swipeThreshold || 50)) {
      const velocity = Math.abs(deltaX) / (Date.now() - startTime)
      
      if (velocity > (this.gestureConfig.swipeVelocity || 0.3)) {
        const direction = deltaX > 0 ? 'right' : 'left'
        this.triggerCallback('swipe', {
          direction,
          velocity,
          deltaX,
          deltaY,
          target: event.target
        })
      }
    }
  }

  /**
   * Handle mouse up
   */
  private handleMouseUp(event: MouseEvent) {
    const endX = event.clientX
    const endY = event.clientY
    const deltaX = endX - startX
    const deltaY = endY - startY
    const deltaTime = Date.now() - startTime
    
    // Check for click gesture
    if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10 && deltaTime < 200) {
      this.triggerCallback('tap', {
        x: endX,
        y: endY,
        target: event.target
      })
    }
  }

  /**
   * Trigger callback
   */
  private triggerCallback(type: string, data: any) {
    const callbacks = this.callbacks.get(type) || []
    callbacks.forEach(callback => callback(data))
  }

  /**
   * Add event callback
   */
  on(event: string, callback: Function): void {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, [])
    }
    this.callbacks.get(event)?.push(callback)
  }

  /**
   * Remove event callback
   */
  off(event: string, callback: Function): void {
    const callbacks = this.callbacks.get(event) || []
    const index = callbacks.indexOf(callback)
    if (index > -1) {
      callbacks.splice(index, 1)
    }
  }

  /**
   * Destroy the gesture manager
   */
  destroy() {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer)
    }
    this.callbacks.clear()
  }
}

/**
 * React Hooks for micro-interactions
 */
export function useTransition(elementRef: React.RefObject<HTMLElement>, config: TransitionConfig = {}) {
  const [isTransitioning, setIsTransitioning] = React.useState(false)
  
  React.useEffect(() => {
    const element = elementRef.current
    if (!element) return
    
    const transitionManager = TransitionManager.getInstance()
    
    const startTransition = () => {
      setIsTransitioning(true)
      transitionManager.addTransition(element, 'fade-in', config)
    }
    
    const endTransition = () => {
      setIsTransitioning(false)
      transitionManager.removeTransition(element, 'fade-in')
    }
    
    return () => {
      if (isTransitioning) {
        endTransition()
      }
    }
  }, [elementRef.current, config])
  
  return { isTransitioning, startTransition, endTransition }
}

export function useGesture(elementRef: React.RefObject<HTMLElement>, config: GestureConfig = {}) {
  const gestureManager = React.useMemo(() => {
    const manager = GestureManager.getInstance()
    return new GestureManager(config)
  }, [config])
  
  React.useEffect(() => {
    const element = elementRef.current
    if (!element) return
    
    const manager = gestureManager
    
    // Add gesture callbacks
    manager.on('tap', (data) => {
      console.log('[Gesture] Tap detected:', data)
    })
    
    manager.on('swipe', (data) => {
      console.log('[Gesture] Swipe detected:', data)
    })
    
    manager.on('longpress', (data) => {
      console.log('[Gesture] Long press detected:', data)
    })
    
    return () => {
      manager.destroy()
    }
  }, [elementRef.current])
}

/**
 * Utility functions for micro-interactions
 */
export const MicroInteractionUtils = {
  /**
   * Create spring animation
   */
  spring: (element: HTMLElement, to: any, from: any = 0, config: any = {}) => {
    const duration = config.duration || 600
    const easing = config.easing || 'cubic-bezier(0.4, 0, 0.2, 1)'
    
    element.style.transition = `transform ${duration}ms ${easing}`
    element.style.transform = `translateY(${from}px)`
    
    setTimeout(() => {
      element.style.transform = `translateY(${to}px)`
    }, 50)
    
    setTimeout(() => {
      element.style.transform = 'translateY(0)'
    }, duration)
  },

  /**
   * Create fade animation
   */
  fade: (element: HTMLElement, config: any = {}) => {
    const duration = config.duration || 300
    const easing = config.easing || 'ease-in-out'
    
    element.style.transition = `opacity ${duration}ms ${easing}`
    element.style.opacity = '0'
    
    setTimeout(() => {
      element.style.opacity = '1'
    }, 50)
    
    setTimeout(() => {
      element.style.opacity = '0'
      element.style.transition = ''
    }, duration)
  },

  /**
   * Add hover effect
   */
  hover: (element: HTMLElement, config: any = {}) => {
    const duration = config.duration || 200
    const scale = config.scale || 1.05
    
    element.style.transition = `transform ${duration}ms ease-in-out`
    
    element.addEventListener('mouseenter', () => {
      element.style.transform = `scale(${scale})`
    })
    
    element.addEventListener('mouseleave', () => {
      element.style.transform = 'scale(1)'
    })
  },

  /**
   * Create slide animation
   */
  slide: (element: HTMLElement, direction: 'left' | 'right' | 'up' | 'down', config: any = {}) => {
    const duration = config.duration || 400
    const distance = config.distance || 100
    
    element.style.transition = `transform ${duration}ms ease-in-out`
    
    const transforms = {
      left: `translateX(-${distance}px)`,
      right: `translateX(${distance}px)`,
      up: `translateY(-${distance}px)`,
      down: `translateY(${distance}px)`
    }
    
    element.style.transform = transforms[direction]
    
    setTimeout(() => {
      element.style.transform = 'translateX(0)'
    }, duration)
  },

  /**
   * Create staggered animation for multiple elements
   */
  stagger: (elements: HTMLElement[], config: any = {}) => {
    const duration = config.duration || 300
    const stagger = config.stagger || 100
    
    elements.forEach((element, index) => {
      setTimeout(() => {
        element.style.opacity = '1'
        element.style.transform = 'translateY(0)'
      }, index * stagger)
    })
    
    setTimeout(() => {
      elements.forEach(element => {
        element.style.transition = 'opacity 0.3s ease-in-out'
      })
    }, duration + elements.length * stagger)
  }
}