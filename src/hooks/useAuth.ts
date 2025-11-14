/**
 * Enhanced authentication hook with comprehensive state management
 * Provides login, logout, token management, and user state
 */

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export interface User {
  id: string
  email: string
  name: string
  role: 'SUPER_ADMIN' | 'MIDDLE_ADMIN' | 'LOW_ADMIN' | 'COURIER'
  isActive: boolean
  createdAt: string
}

export interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  error: string | null
  isAuthenticated: boolean
}

export interface UseAuthOptions {
  redirectOnUnauth?: boolean
  showToast?: boolean
}

/**
 * Custom hook for authentication state management
 * Handles login, logout, token persistence, and user session
 */
export function useAuth(options: UseAuthOptions = {}) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: false,
    error: null,
    isAuthenticated: false
  })

  const router = useRouter()
  const { redirectOnUnauth = true, showToast = true } = options

  /**
   * Initialize auth state from localStorage
   */
  useEffect(() => {
    const token = localStorage.getItem('token')
    const userStr = localStorage.getItem('user')
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User
        setAuthState({
          user,
          token,
          isLoading: false,
          error: null,
          isAuthenticated: true
        })
      } catch (error) {
        console.error('Failed to parse user data:', error)
        clearAuthData()
      }
    }
  }, [])

  /**
   * Login function with error handling and toast notifications
   */
  const login = useCallback(async (email: string, password: string) => {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }))

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Login failed')
      }

      const { user, token } = data

      // Store auth data
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))

      setAuthState({
        user,
        token,
        isLoading: false,
        error: null,
        isAuthenticated: true
      })

      if (showToast) {
        toast.success(`Добро пожаловать, ${user.name}!`)
      }

      // Redirect based on role
      const redirectPath = getRedirectPath(user.role)
      router.push(redirectPath)

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed'
      
      setAuthState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
        isAuthenticated: false
      }))

      if (showToast) {
        toast.error(errorMessage)
      }
    }
  }, [router, showToast])

  /**
   * Logout function with cleanup and redirect
   */
  const logout = useCallback(() => {
    try {
      // Clear auth data
      localStorage.removeItem('token')
      localStorage.removeItem('user')

      setAuthState({
        user: null,
        token: null,
        isLoading: false,
        error: null,
        isAuthenticated: false
      })

      if (showToast) {
        toast.success('Вы вышли из системы')
      }

      // Redirect to login
      if (redirectOnUnauth) {
        router.push('/')
      }
    } catch (error) {
      console.error('Logout error:', error)
    }
  }, [redirectOnUnauth, showToast])

  /**
   * Update user state
   */
  const updateUser = useCallback((userData: Partial<User>) => {
    setAuthState(prev => {
      if (!prev.user) return prev
      
      const updatedUser = { ...prev.user, ...userData }
      localStorage.setItem('user', JSON.stringify(updatedUser))
      
      return {
        ...prev,
        user: updatedUser
      }
    })
  }, [])

  /**
   * Check if user has specific role
   */
  const hasRole = useCallback((role: User['role']) => {
    return authState.user?.role === role
  }, [authState.user])

  /**
   * Check if user has any of the specified roles
   */
  const hasAnyRole = useCallback((roles: User['role'][]) => {
    return authState.user ? roles.includes(authState.user.role) : false
  }, [authState.user])

  /**
   * Get user permissions based on role
   */
  const getPermissions = useCallback(() => {
    if (!authState.user) return []

    const rolePermissions = {
      SUPER_ADMIN: ['read', 'write', 'delete', 'admin'],
      MIDDLE_ADMIN: ['read', 'write', 'orders', 'admin'],
      LOW_ADMIN: ['read', 'write', 'orders'],
      COURIER: ['read', 'write', 'orders', 'delivery']
    }

    return rolePermissions[authState.user.role] || []
  }, [authState.user])

  return {
    ...authState,
    login,
    logout,
    updateUser,
    hasRole,
    hasAnyRole,
    getPermissions
  }
}

/**
 * Get redirect path based on user role
 */
function getRedirectPath(role: User['role']): string {
  const redirectPaths = {
    SUPER_ADMIN: '/super-admin',
    MIDDLE_ADMIN: '/middle-admin',
    LOW_ADMIN: '/low-admin',
    COURIER: '/courier'
  }

  return redirectPaths[role] || '/'
}

/**
 * Clear authentication data
 */
function clearAuthData(): void {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}