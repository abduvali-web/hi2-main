'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { FieldError } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { AlertCircle, CheckCircle, Eye, EyeOff } from 'lucide-react'
import { KeyboardNavigationManager } from '@/lib/keyboard-navigation'

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: FieldError
  helperText?: string
  icon?: React.ReactNode
  required?: boolean
  validating?: boolean
  showPasswordToggle?: boolean
  onValidationChange?: (isValid: boolean, value: string) => void
  debounceMs?: number
}

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
  (
    {
      label,
      error,
      helperText,
      icon,
      required,
      validating = false,
      showPasswordToggle = false,
      onValidationChange,
      debounceMs = 300,
      className,
      disabled,
      type: inputType,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false)
    const [isValid, setIsValid] = useState<boolean | null>(null)
    const [debouncedValue, setDebouncedValue] = useState('')
    const [optimisticValue, setOptimisticValue] = useState('')
    const id = props.id || props.name || Math.random().toString(36).substr(2, 9)
    const hasError = !!error
    const isPassword = inputType === 'password'
    const actualType = isPassword && showPasswordToggle ? (showPassword ? 'text' : 'password') : inputType
    
    const { announceSuccess, announceError } = useScreenReaderAnnouncement()
    
    // Refs for keyboard navigation
    const inputRef = useRef<HTMLInputElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const [navManager, setNavManager] = useState<KeyboardNavigationManager | null>(null)

    // Merge refs
    const mergedRef = useCallback((node: HTMLInputElement) => {
      inputRef.current = node
      if (typeof ref === 'function') {
        ref(node)
      } else if (ref) {
        ref.current = node
      }
    }, [ref])

    // Initialize keyboard navigation for form groups
    useEffect(() => {
      if (containerRef.current) {
        const manager = new KeyboardNavigationManager(containerRef.current, {
          arrowKeys: true,
          activationKeys: true,
          escapeKey: true,
          wrap: false
        })
        setNavManager(manager)
        
        return () => {
          manager.destroy()
        }
      }
    }, [])

    // Enhanced keyboard event handlers
    const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
      if (disabled || validating) return

      // Handle Escape key to clear input or cancel
      if (event.key === 'Escape') {
        event.preventDefault()
        if (inputRef.current?.value) {
          inputRef.current.value = ''
          props.onChange?.({ target: { value: '' } } as any)
        } else {
          // Move to previous field if empty
          const form = inputRef.current?.form
          if (form) {
            const inputs = Array.from(form.querySelectorAll<HTMLInputElement>('input, select, textarea'))
            const currentIndex = inputs.indexOf(inputRef.current!)
            if (currentIndex > 0) {
              inputs[currentIndex - 1].focus()
            }
          }
        }
      }

      // Handle Enter key for form submission
      if (event.key === 'Enter' && !isPassword) {
        const form = inputRef.current?.form
        if (form) {
          event.preventDefault()
          const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]')
          submitButton?.click()
        }
      }

      // Handle Tab with modifiers for better navigation
      if (event.key === 'Tab') {
        if (event.shiftKey && inputRef.current?.selectionStart === 0) {
          // Shift+Tab at beginning - normal behavior
          return
        } else if (!event.shiftKey && inputRef.current?.selectionStart === inputRef.current.value.length) {
          // Tab at end - normal behavior
          return
        }
      }
    }, [disabled, validating, isPassword, props.onChange])

    // Handle password toggle with keyboard
    const handlePasswordToggleKeyDown = useCallback((event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        setShowPassword(!showPassword)
      }
    }, [showPassword])

    // Debounce validation
    useEffect(() => {
      const timer = setTimeout(() => {
        if (props.value !== undefined) {
          setDebouncedValue(props.value as string)
        }
      }, debounceMs)

      return () => clearTimeout(timer)
    }, [props.value, debounceMs])

    // Real-time validation
    useEffect(() => {
      if (onValidationChange && debouncedValue !== undefined) {
        const isValidValue = !hasError && debouncedValue.length > 0
        setIsValid(isValidValue)
        onValidationChange(isValidValue, debouncedValue)
      }
    }, [debouncedValue, hasError, onValidationChange])

    const inputTypeIcon = () => {
      if (validating) {
        return <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent"></div>
      }
      
      if (isValid === true) {
        return <CheckCircle className="w-4 h-4 text-green-500" />
      }
      
      if (isValid === false || hasError) {
        return <AlertCircle className="w-4 h-4 text-red-500" />
      }
      
      return null
    }

    return (
      <div ref={containerRef} className="w-full space-y-1.5" role="group" aria-labelledby={label ? `${id}-label` : undefined}>
        {label && (
          <label
            id={`${id}-label`}
            htmlFor={id}
            className={cn(
              'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-1',
              hasError && 'text-red-600 dark:text-red-400'
            )}
          >
            {label}
            {required && <span className="text-red-600 ml-1" aria-label="required field">*</span>}
            {validating && (
              <span className="text-xs text-blue-600" aria-live="polite">(Validating...)</span>
            )}
          </label>
        )}

        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              {icon}
            </div>
          )}

          <Input
            ref={mergedRef}
            id={id}
            type={actualType}
            disabled={disabled || validating}
            className={cn(
              'transition-colors',
              hasError && 'border-red-500 focus-visible:ring-red-500',
              isValid === true && 'border-green-500 focus-visible:ring-green-500',
              icon && 'pl-10',
              (isPassword || showPasswordToggle) && 'pr-10',
              className
            )}
            aria-invalid={hasError}
            aria-describedby={hasError ? `${id}-error` : helperText ? `${id}-helper` : undefined}
            onKeyDown={handleKeyDown}
            {...props}
          />

          {/* Password toggle or validation status */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
            {isPassword && showPasswordToggle ? (
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                onKeyDown={handlePasswordToggleKeyDown}
                className="text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                disabled={disabled}
                tabIndex={disabled ? -1 : 0}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            ) : (
              inputTypeIcon()
            )}
          </div>
        </div>

        {/* Enhanced error and helper text */}
        {(error || helperText) && (
          <div className="space-y-1">
            <div
              id={hasError ? `${id}-error` : `${id}-helper`}
              className={cn(
                'text-sm flex items-start gap-1',
                hasError ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'
              )}
            >
              {error && <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />}
              <span>{error?.message || helperText}</span>
            </div>
            
            {/* Character count for text inputs */}
            {props.maxLength && debouncedValue && (
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {debouncedValue.length}/{props.maxLength} characters
              </div>
            )}
          </div>
        )}
      </div>
    )
  }
)

FormInput.displayName = 'FormInput'
