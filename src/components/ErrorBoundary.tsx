'use client'

import React from 'react'
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface Props {
  children: React.ReactNode
  fallback?: React.ComponentType<{ error: Error; retry: () => void }>
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
  isolate?: boolean // Whether to isolate errors to this component only
}

interface State {
  hasError: boolean
  error?: Error
  errorInfo?: React.ErrorInfo
  retryCount: number
}

export class ErrorBoundary extends React.Component<Props, State> {
  private maxRetries = 3
  private retryTimeouts: NodeJS.Timeout[] = []

  constructor(props: Props) {
    super(props)
    this.state = { 
      hasError: false, 
      retryCount: 0 
    }
  }

  static getDerivedStateFromError(error: Error): State {
    return { 
      hasError: true, 
      error,
      retryCount: 0 
    }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo })
    
    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.group('🚨 Error Boundary Caught Error')
      console.error('Error:', error)
      console.error('Error Info:', errorInfo)
      console.error('Component Stack:', errorInfo.componentStack)
      console.groupEnd()
    }

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo)
    }

    // Send to error tracking service in production
    if (process.env.NODE_ENV === 'production') {
      this.logErrorToService(error, errorInfo)
    }
  }

  componentWillUnmount() {
    // Clear any pending retry timeouts
    this.retryTimeouts.forEach(timeout => clearTimeout(timeout))
  }

  private logErrorToService = (error: Error, errorInfo: React.ErrorInfo) => {
    try {
      // Prepare error data for logging service
      const errorData = {
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
        userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'SSR',
        url: typeof window !== 'undefined' ? window.location.href : 'SSR',
        retryCount: this.state.retryCount
      }

      // Send to logging endpoint or external service
      fetch('/api/errors/log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(errorData),
      }).catch(err => {
        console.warn('Failed to log error to service:', err)
      })

      // Example for Sentry (if available):
      // if (typeof Sentry !== 'undefined') {
      //   Sentry.captureException(error, {
      //     contexts: {
      //       react: errorInfo,
      //       custom: { retryCount: this.state.retryCount }
      //     }
      //   })
      // }
    } catch (loggingError) {
      console.warn('Error logging failed:', loggingError)
    }
  }

  private handleRetry = () => {
    if (this.state.retryCount >= this.maxRetries) {
      return
    }

    this.setState(prevState => ({ 
      hasError: false, 
      retryCount: prevState.retryCount + 1 
    }))

    // Clear error after a short delay to allow re-render
    const timeout = setTimeout(() => {
      this.setState({ hasError: false })
    }, 100)
    
    this.retryTimeouts.push(timeout)
  }

  private handleReset = () => {
    this.setState({ 
      hasError: false, 
      error: undefined, 
      errorInfo: undefined, 
      retryCount: 0 
    })
  }

  private handleGoHome = () => {
    window.location.href = '/'
  }

  private canRetry = () => {
    return this.state.retryCount < this.maxRetries
  }

  render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback
        return (
          <FallbackComponent 
            error={this.state.error!} 
            retry={this.handleRetry} 
          />
        )
      }

      // Default error UI
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
              </div>
              <CardTitle className="text-2xl text-red-900 dark:text-red-100">
                Something went wrong
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert variant="destructive">
                <AlertDescription>
                  {this.props.isolate 
                    ? 'An error occurred in this component. The rest of the application continues to work.'
                    : 'We're sorry, an unexpected error occurred. Please try refreshing the page.'
                  }
                </AlertDescription>
              </Alert>

              {this.state.error && (
                <div className="space-y-2">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    <strong>Error:</strong> {this.state.error.message}
                  </p>
                  
                  {process.env.NODE_ENV === 'development' && (
                    <details className="bg-slate-100 dark:bg-slate-800 rounded p-4">
                      <summary className="cursor-pointer font-semibold text-sm mb-2">
                        Debug Information
                      </summary>
                      <div className="space-y-2 text-xs">
                        <div>
                          <strong>Stack Trace:</strong>
                          <pre className="mt-1 whitespace-pre-wrap bg-red-50 dark:bg-red-950 p-2 rounded overflow-auto max-h-32">
                            {this.state.error.stack}
                          </pre>
                        </div>
                        {this.state.errorInfo && (
                          <div>
                            <strong>Component Stack:</strong>
                            <pre className="mt-1 whitespace-pre-wrap bg-blue-50 dark:bg-blue-950 p-2 rounded overflow-auto max-h-32">
                              {this.state.errorInfo.componentStack}
                            </pre>
                          </div>
                        )}
                        <div>
                          <strong>Retry Count:</strong> {this.state.retryCount}/{this.maxRetries}
                        </div>
                      </div>
                    </details>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                {this.canRetry() && (
                  <Button 
                    onClick={this.handleRetry}
                    className="flex items-center gap-2"
                    variant="default"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Try Again
                  </Button>
                )}
                
                <Button 
                  onClick={this.handleReset}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reset Component
                </Button>

                {!this.props.isolate && (
                  <Button 
                    onClick={this.handleGoHome}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <Home className="w-4 h-4" />
                    Go Home
                  </Button>
                )}

                {process.env.NODE_ENV === 'development' && (
                  <Button 
                    onClick={() => console.log(this.state.error, this.state.errorInfo)}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <Bug className="w-4 h-4" />
                    Debug
                  </Button>
                )}
              </div>

              {!this.canRetry() && (
                <Alert>
                  <AlertDescription>
                    Maximum retry attempts reached. Please refresh the page or contact support if the problem persists.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>
      )
    }

    return this.props.children
  }
}

// HOC for easier usage
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<Props, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  )

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`  
  return WrappedComponent
}