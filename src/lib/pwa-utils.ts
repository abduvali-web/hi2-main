/**
 * Progressive Web App (PWA) Utilities
 * Manages service worker registration, offline functionality, and PWA features
 */

export interface PWAInstallPrompt {
  /** Whether the app can be installed */
  isInstallable: boolean
  /** Prompt user to install */
  prompt: () => Promise<void>
  /** User's choice */
  userChoice: 'accepted' | 'dismissed' | null
}

export interface PWAUpdateAvailable {
  /** Whether an update is available */
  isAvailable: boolean
  /** New version */
  newVersion: string
  /** Prompt user to update */
  prompt: () => Promise<void>
}

export interface OfflineStorage {
  /** Store data for offline use */
  set: (key: string, data: any) => Promise<void>
  /** Retrieve stored data */
  get: (key: string) => Promise<any>
  /** Remove stored data */
  remove: (key: string) => Promise<void>
  /** Clear all stored data */
  clear: () => Promise<void>
}

/**
 * PWA Manager
 * Handles PWA installation, updates, and offline functionality
 */
export class PWAManager {
  private static instance: PWAManager
  private deferredPrompt: PWAInstallPrompt | null = null
  private deferredUpdate: PWAUpdateAvailable | null = null
  private swRegistration: ServiceWorkerRegistration | null = null
  private isOnline: boolean = navigator.onLine
  private onlineStatusListeners: Set<() => void> = new Set()

  static getInstance(): PWAManager {
    if (!PWAManager.instance) {
      PWAManager.instance = new PWAManager()
    }
    return PWAManager.instance
  }

  private constructor() {
    this.setupEventListeners()
    this.checkForUpdates()
  }

  /**
   * Setup event listeners for PWA features
   */
  private setupEventListeners() {
    // Listen for beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      this.deferredPrompt = {
        isInstallable: true,
        prompt: () => {
          if (this.deferredPrompt) {
            this.deferredPrompt.prompt()
          }
        },
        userChoice: null
      }
    })

    // Listen for app installed event
    window.addEventListener('appinstalled', () => {
      console.log('[PWA] App installed successfully')
      this.deferredPrompt = null
    })

    // Listen for online/offline events
    window.addEventListener('online', () => {
      this.isOnline = true
      this.notifyOnlineStatusChange(true)
    })

    window.addEventListener('offline', () => {
      this.isOnline = false
      this.notifyOnlineStatusChange(false)
    })

    // Listen for service worker messages
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        this.handleServiceWorkerMessage(event)
      })
    }
  }

  /**
   * Handle service worker messages
   */
  private handleServiceWorkerMessage(event: MessageEvent) {
    const { type, data } = event.data

    switch (type) {
      case 'ONLINE_STATUS':
        this.isOnline = data.online
        this.notifyOnlineStatusChange(data.online)
        break

      case 'UPDATE_AVAILABLE':
        this.deferredUpdate = {
          isAvailable: true,
          newVersion: data.version,
          prompt: () => this.promptUpdate(data.version)
        }
        break

      case 'CACHE_UPDATED':
        console.log('[PWA] Cache updated:', data)
        break

      default:
        console.log('[PWA] Unknown message type:', type)
    }
  }

  /**
   * Notify listeners of online status changes
   */
  private notifyOnlineStatusChange(online: boolean) {
    this.onlineStatusListeners.forEach(listener => listener(online))
  }

  /**
   * Register service worker
   */
  async registerServiceWorker(): Promise<boolean> {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'all'
        })

        this.swRegistration = registration
        
        // Check for updates
        registration.addEventListener('updatefound', () => {
          console.log('[PWA] Service worker update found')
          this.checkForUpdates()
        })

        // Handle service worker controlling the page
        if (registration.active) {
          console.log('[PWA] Service worker is active')
        }

        // Handle waiting service worker
        if (registration.waiting) {
          console.log('[PWA] Service worker is waiting')
          registration.waiting.postMessage({ type: 'SKIP_WAITING' })
        }

        return true
      } catch (error) {
        console.error('[PWA] Service worker registration failed:', error)
        return false
      }
    }

    return false
  }

  /**
   * Check for PWA updates
   */
  private async checkForUpdates() {
    if (!this.swRegistration) return

    try {
      const registration = await this.swRegistration.update()
      if (registration) {
        console.log('[PWA] Update available:', registration)
        this.deferredUpdate = {
          isAvailable: true,
          newVersion: registration.version || 'unknown',
          prompt: () => this.promptUpdate(registration.version || 'unknown')
        }
      }
    } catch (error) {
      console.error('[PWA] Update check failed:', error)
    }
  }

  /**
   * Prompt user to install PWA
   */
  private async promptUpdate(version: string): Promise<void> {
    if (!this.deferredUpdate) return

    try {
      const result = await this.deferredUpdate.prompt()
      this.deferredUpdate.userChoice = result
      
      if (result === 'accepted') {
        console.log('[PWA] Update accepted by user')
        // Reload to apply update
        window.location.reload()
      } else {
        console.log('[PWA] Update dismissed by user')
      }
    } catch (error) {
      console.error('[PWA] Update prompt failed:', error)
    }
  }

  /**
   * Get install prompt
   */
  getInstallPrompt(): PWAInstallPrompt | null {
    return this.deferredPrompt
  }

  /**
   * Get update availability
   */
  getUpdateAvailable(): PWAUpdateAvailable | null {
    return this.deferredUpdate
  }

  /**
   * Check if app is installed
   */
  isInstalled(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches
  }

  /**
   * Check if app is online
   */
  isOnlineStatus(): boolean {
    return this.isOnline
  }

  /**
   * Add online status listener
   */
  addOnlineStatusListener(listener: (online: boolean) => void): void {
    this.onlineStatusListeners.add(listener)
    listener(this.isOnline)
  }

  /**
   * Remove online status listener
   */
  removeOnlineStatusListener(listener: (online: boolean) => void): void {
    this.onlineStatusListeners.delete(listener)
  }

  /**
   * Show notification
   */
  async showNotification(title: string, options: NotificationOptions = {}): Promise<void> {
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(title, {
        icon: '/logo.svg',
        badge: '/badge-icon.png',
        tag: 'z-ai-notification',
        requireInteraction: true,
        ...options
      })

      notification.onclick = () => {
        console.log('[PWA] Notification clicked:', title)
        notification.close()
      }

      // Auto-close after 5 seconds
      setTimeout(() => {
        notification.close()
      }, 5000)

      return Promise.resolve()
    }
  }

  /**
   * Request notification permission
   */
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return 'denied'
    }

    if (Notification.permission === 'granted') {
      return 'granted'
    }

    const permission = await Notification.requestPermission()
    return permission
  }

  /**
   * Get service worker version
   */
  async getServiceWorkerVersion(): Promise<string | null> {
    if (!this.swRegistration) return null

    try {
      const response = await fetch('/sw-version')
      if (response.ok) {
        const data = await response.json()
        return data.version
      }
    } catch (error) {
      console.error('[PWA] Failed to get service worker version:', error)
      return null
    }
  }

  /**
   * Destroy the PWA manager
   */
  destroy() {
    this.deferredPrompt = null
    this.deferredUpdate = null
    this.onlineStatusListeners.clear()
  }
}

/**
 * React Hook for PWA functionality
 */
export function usePWA() {
  const [pwaManager] = React.useState(() => PWAManager.getInstance())
  const [isOnline, setIsOnline] = React.useState(() => navigator.onLine)

  React.useEffect(() => {
    const manager = PWAManager.getInstance()
    
    // Register service worker
    manager.registerServiceWorker()
    
    // Add online status listener
    const handleOnlineChange = (online: boolean) => {
      setIsOnline(online)
    }
    
    manager.addOnlineStatusListener(handleOnlineChange)
    
    return () => {
      manager.removeOnlineStatusListener(handleOnlineChange)
    }
  }, [])

  return {
    pwaManager: pwaManager[0],
    isOnline,
    isInstalled: pwaManager[0]?.isInstalled() || false,
    installPrompt: pwaManager[0]?.getInstallPrompt(),
    updateAvailable: pwaManager[0]?.getUpdateAvailable(),
    showNotification: pwaManager[0]?.showNotification.bind(pwaManager[0]),
    requestNotificationPermission: pwaManager[0]?.requestNotificationPermission.bind(pwaManager[0])
  }
}

/**
 * Offline storage utilities
 */
export const OfflineStorage: OfflineStorage = {
  /**
   * Store data in IndexedDB for offline use
   */
  async set(key: string, data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('ZAI-OfflineDB', 1)
      request.onsuccess = () => {
        const db = request.result
        const transaction = db.transaction(['offlineData'], 'readwrite')
        const store = transaction.objectStore('offlineData')
        
        const putRequest = store.put({ id: key, data, timestamp: Date.now() })
        putRequest.onsuccess = () => resolve()
        putRequest.onerror = () => reject(new Error('Failed to store offline data'))
      }
      
      request.onerror = () => reject(new Error('Failed to open offline database'))
    })
  },

  /**
   * Retrieve data from IndexedDB
   */
  async get(key: string): Promise<any> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('ZAI-OfflineDB', 1)
      request.onsuccess = () => {
        const db = request.result
        const transaction = db.transaction(['offlineData'], 'readonly')
        const store = transaction.objectStore('offlineData')
        
        const getRequest = store.get(key)
        getRequest.onsuccess = () => {
          resolve(getRequest.result?.data)
        }
        getRequest.onerror = () => reject(new Error('Failed to retrieve offline data'))
      }
      
      request.onerror = () => reject(new Error('Failed to open offline database'))
    })
  },

  /**
   * Remove data from IndexedDB
   */
  async remove(key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('ZAI-OfflineDB', 1)
      request.onsuccess = () => {
        const db = request.result
        const transaction = db.transaction(['offlineData'], 'readwrite')
        const store = transaction.objectStore('offlineData')
        
        const deleteRequest = store.delete(key)
        deleteRequest.onsuccess = () => resolve()
        deleteRequest.onerror = () => reject(new Error('Failed to remove offline data'))
      }
      
      request.onerror = () => reject(new Error('Failed to open offline database'))
    })
  },

  /**
   * Clear all offline data
   */
  async clear(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('ZAI-OfflineDB', 1)
      request.onsuccess = () => {
        const db = request.result
        const transaction = db.transaction(['offlineData'], 'readwrite')
        const store = transaction.objectStore('offlineData')
        
        const clearRequest = store.clear()
        clearRequest.onsuccess = () => resolve()
        clearRequest.onerror = () => reject(new Error('Failed to clear offline data'))
      }
      
      request.onerror = () => reject(new Error('Failed to open offline database'))
    })
  }
}

/**
 * PWA installation utilities
 */
export const PWAUtils = {
  /**
   * Check if PWA is supported
   */
  isSupported(): boolean {
    return 'serviceWorker' in navigator && 'PushManager' in window
  },

  /**
   * Get PWA installation status
   */
  getInstallStatus(): {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      return 'installed'
    } else if (window.navigator.standalone) {
      return 'installed'
    } else if (document.referrer.includes('android-app://')) {
      return 'installed'
    } else {
      return 'installable'
    }
  },

  /**
   * Show install prompt
   */
  async showInstallPrompt(): Promise<boolean> {
    const manager = PWAManager.getInstance()
    const prompt = manager.getInstallPrompt()
    
    if (prompt && prompt.isInstallable) {
      try {
        await prompt.prompt()
        return prompt.userChoice === 'accepted'
      } catch (error) {
        console.error('[PWA] Install prompt failed:', error)
        return false
      }
    }
    
    return false
  },

  /**
   * Check for PWA updates
   */
  async checkForUpdates(): Promise<boolean> {
    const manager = PWAManager.getInstance()
    const update = manager.getUpdateAvailable()
    
    if (update && update.isAvailable) {
      try {
        await update.prompt()
        return true
      } catch (error) {
        console.error('[PWA] Update prompt failed:', error)
        return false
      }
    }
    
    return false
  }
}