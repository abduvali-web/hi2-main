'use client'

import React, { useEffect, useState } from 'react'
import { usePWA, PWAUtils } from '@/lib/pwa-utils'

interface PWAContextType {
  isOnline: boolean
  isInstalled: boolean
  installPrompt: any
  updateAvailable: any
  showNotification: (title: string, options?: NotificationOptions) => Promise<void>
  requestNotificationPermission: () => Promise<NotificationPermission>
}

const PWAContext = React.createContext<PWAContextType | undefined>(undefined)

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const pwa = usePWA()
  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [showUpdateBanner, setShowUpdateBanner] = useState(false)

  useEffect(() => {
    // Show install banner if app is installable
    if (pwa.installPrompt && PWAUtils.getInstallStatus() === 'installable') {
      setShowInstallBanner(true)
    }

    // Show update banner if update is available
    if (pwa.updateAvailable && pwa.updateAvailable.isAvailable) {
      setShowUpdateBanner(true)
    }
  }, [pwa.installPrompt, pwa.updateAvailable])

  const handleInstallClick = async () => {
    if (pwa.installPrompt) {
      const installed = await PWAUtils.showInstallPrompt()
      setShowInstallBanner(false)
      
      if (installed) {
        console.log('[PWA] App installed successfully')
      }
    }
  }

  const handleUpdateClick = async () => {
    if (pwa.updateAvailable) {
      const updated = await PWAUtils.checkForUpdates()
      setShowUpdateBanner(false)
      
      if (updated) {
        console.log('[PWA] App updated successfully')
      }
    }
  }

  const handleNotificationPermission = async () => {
    const permission = await pwa.requestNotificationPermission()
    if (permission === 'granted') {
      await pwa.showNotification('Notifications enabled!', {
        body: 'You will now receive delivery updates and notifications.',
        icon: '/logo.svg'
      })
    }
  }

  const dismissInstallBanner = () => {
    setShowInstallBanner(false)
  }

  const dismissUpdateBanner = () => {
    setShowUpdateBanner(false)
  }

  const contextValue: PWAContextType = {
    isOnline: pwa.isOnline,
    isInstalled: pwa.isInstalled,
    installPrompt: pwa.installPrompt,
    updateAvailable: pwa.updateAvailable,
    showNotification: pwa.showNotification,
    requestNotificationPermission: handleNotificationPermission
  }

  return (
    <PWAContext.Provider value={contextValue}>
      {children}
      
      {/* Install Banner */}
      {showInstallBanner && (
        <div className="fixed bottom-4 left-4 right-4 z-50 bg-primary text-primary-foreground p-4 rounded-lg shadow-lg max-w-sm mx-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2L2 7l5 5h11l-5 5H5a2 2 0 00-2 2v14a2 2 0 002 2H5a2 2 0 00-2 2zm2 5h11a2 2 0 00-2 2v14a2 2 0 002 2H5a2 2 0 00-2 2z"/>
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">Install Z.ai</h3>
                <p className="text-sm opacity-90">Get the full experience with our PWA</p>
              </div>
            </div>
            <button
              onClick={dismissInstallBanner}
              className="p-2 rounded-md bg-background/20 hover:bg-background/10 transition-colors"
              aria-label="Dismiss install prompt"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 18L18 6M6 6l12 12 12 12"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Update Banner */}
      {showUpdateBanner && (
        <div className="fixed top-4 left-4 right-4 z-50 bg-primary text-primary-foreground p-4 rounded-lg shadow-lg max-w-sm mx-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 4v16a1 1 0 00-1 1H4a1 1 0 00-1 1v16a1 1 0 002 2H4a1 1 0 00-1 1zm1 1h10a1 1 0 00-1 1v10a1 1 0 002-2H4a1 1 0 00-1 1z"/>
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">Update Available</h3>
                <p className="text-sm opacity-90">
                  A new version ({pwa.updateAvailable?.newVersion}) is available!
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleUpdateClick}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                aria-label="Update app"
              >
                Update Now
              </button>
              <button
                onClick={dismissUpdateBanner}
                className="px-4 py-2 bg-background/20 hover:bg-background/10 transition-colors"
                aria-label="Dismiss update"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline Indicator */}
      {!pwa.isOnline && (
        <div className="fixed top-4 right-4 z-40 bg-yellow-100 text-yellow-800 px-4 py-2 rounded-lg shadow-lg max-w-xs">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8.5 18a2.25 2.25 0 00-4.5 4.5H4a2.25 2.25 0 00-4.5 4.5v16a2.25 2.25 0 00-4.5 4.5H4a2.25 2.25 0 00-4.5 4.5zm2.25 2.25 0 00-4.5 4.5v16a2.25 2.25 0 00-4.5 4.5z"/>
            </svg>
            <span className="text-sm font-medium">Offline</span>
          </div>
        </div>
      )}
    </PWAContext.Provider>
  )
}

export function usePWAContext() {
  const context = React.useContext(PWAContext)
  if (!context) {
    throw new Error('usePWAContext must be used within a PWAProvider')
  }
  return context
}