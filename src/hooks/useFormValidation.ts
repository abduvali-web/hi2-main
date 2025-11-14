/**
 * Enhanced custom hook for form validation using react-hook-form and zod
 * Provides unified form handling, real-time validation, and error display
 *
 * Usage:
 * const { register, handleSubmit, errors, isLoading, isValid, validateField } = useFormValidation(Schema, onSubmit)
 */

import { useCallback, useEffect, useState } from 'react'
import { useForm, FieldValues, SubmitHandler, UseFormProps, UseFormReturn, ControllerRenderProps } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ZodSchema, ZodError } from 'zod'
import { toast } from 'sonner'

interface UseFormValidationOptions<T extends FieldValues> extends Omit<UseFormProps<T>, 'resolver'> {
  onSuccess?: (data: T) => void | Promise<void>
  onError?: (error: unknown) => void | Promise<void>
  showSuccessToast?: boolean
  successMessage?: string
  showErrorToast?: boolean
  validateOnChange?: boolean // Enable real-time validation on change
  validateOnBlur?: boolean // Enable validation on blur
  debounceMs?: number // Debounce validation for better UX
  resetOnSuccess?: boolean // Reset form after successful submission
}

interface FieldValidationResult {
  isValid: boolean
  error?: string
}

export function useFormValidation<T extends FieldValues>(
  schema: ZodSchema,
  onSubmit: SubmitHandler<T>,
  options: UseFormValidationOptions<T> = {}
): UseFormReturn<T> & {
  isLoading: boolean
  isValid: boolean
  validateField: (fieldName: string, value: any) => FieldValidationResult
  validateForm: () => Promise<boolean>
  clearErrors: () => void
} {
  const {
    onSuccess,
    onError,
    showSuccessToast = false,
    successMessage = 'Успешно сохранено',
    showErrorToast = true,
    validateOnChange = true,
    validateOnBlur = true,
    debounceMs = 300,
    resetOnSuccess = true,
    ...formOptions
  } = options

  const [fieldValidationErrors, setFieldValidationErrors] = useState<Record<string, string>>({})
  const [isValidating, setIsValidating] = useState(false)

  const form = useForm<T>({
    resolver: zodResolver(schema, {
      mode: validateOnChange ? 'onChange' : validateOnBlur ? 'onBlur' : 'onSubmit',
    }),
    ...formOptions,
  })

  // Real-time field validation
  const validateField = useCallback((fieldName: string, value: any): FieldValidationResult => {
    try {
      // Create a partial schema for the specific field
      const fieldSchema = schema.pick({ [fieldName]: true } as any)
      const result = fieldSchema.safeParse({ [fieldName]: value })
      
      if (result.success) {
        // Clear any existing error for this field
        setFieldValidationErrors(prev => {
          const newErrors = { ...prev }
          delete newErrors[fieldName]
          return newErrors
        })
        return { isValid: true }
      } else {
        // Set error for this field
        const errorMessage = result.error.issues[0]?.message || 'Invalid value'
        setFieldValidationErrors(prev => ({
          ...prev,
          [fieldName]: errorMessage
        }))
        return { isValid: false, error: errorMessage }
      }
    } catch (error) {
      return { isValid: false, error: 'Validation error' }
    }
  }, [schema])

  // Validate entire form
  const validateForm = useCallback(async (): Promise<boolean> => {
    setIsValidating(true)
    try {
      const result = await form.trigger()
      setIsValidating(false)
      return result
    } catch (error) {
      setIsValidating(false)
      return false
    }
  }, [form])

  // Clear all errors
  const clearErrors = useCallback(() => {
    form.clearErrors()
    setFieldValidationErrors({})
  }, [form])

  // Enhanced submit handler
  const handleSubmitWithValidation = useCallback(
    async (data: T) => {
      try {
        // Validate form before submission
        const isValid = await validateForm()
        if (!isValid) {
          return
        }

        await onSubmit(data)
        if (onSuccess) {
          await onSuccess(data)
        }
        
        if (showSuccessToast) {
          toast.success(successMessage)
        }
        
        if (resetOnSuccess) {
          form.reset()
          setFieldValidationErrors({})
        }
      } catch (error) {
        if (onError) {
          await onError(error)
        }
        
        if (showErrorToast) {
          const message = error instanceof Error ? error.message : 'Произошла ошибка'
          toast.error(message)
        }
      }
    },
    [onSubmit, onSuccess, onError, showSuccessToast, successMessage, resetOnSuccess, validateForm]
  )

  // Watch for changes and validate in real-time if enabled
  useEffect(() => {
    if (!validateOnChange) return

    const subscription = form.watch((value, { name }) => {
      if (name && value[name] !== undefined) {
        // Debounce validation
        const timeout = setTimeout(() => {
          validateField(name, value[name])
        }, debounceMs)

        return () => clearTimeout(timeout)
      }
    })

    return () => subscription.unsubscribe()
  }, [form.watch, validateOnChange, validateField, debounceMs])

  return {
    ...form,
    isLoading: form.formState.isSubmitting || isValidating,
    isValid: form.formState.isValid && Object.keys(fieldValidationErrors).length === 0,
    validateField,
    validateForm,
    clearErrors,
    handleSubmit: form.handleSubmit(handleSubmitWithValidation),
    // Enhanced error state that includes real-time validation errors
    errors: {
      ...form.formState.errors,
      ...fieldValidationErrors
    } as any
  }
}

/**
 * Helper hook to get field error message
 * Usage: const error = useFieldError(errors.email)
 */
export function useFieldError(fieldError: any): string | undefined {
  return fieldError?.message
}

/**
 * Helper function to format validation errors for display
 */
export function formatValidationErrors(errors: FieldValues): Record<string, string> {
  const formatted: Record<string, string> = {}
  Object.keys(errors).forEach((key) => {
    const error = errors[key]
    if (error?.message) {
      formatted[key] = error.message
    }
  })
  return formatted
}
