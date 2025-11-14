/**
 * Service Worker for Offline Functionality
 * Provides caching, background sync, and offline support
 */

const CACHE_NAME = 'z-ai-cache-v1'
const STATIC_CACHE_NAME = 'z-ai-static-v1'
const DYNAMIC_CACHE_NAME = 'z-ai-dynamic-v1'
const CACHE_VERSION = '1.0.0'

// Files to cache immediately
const STATIC_ASSETS = [
  '/',
  '/logo.svg',
  '/_next/static/css/app/layout.css',
  '/_next/static/chunks/webpack.js',
  '/_next/static/chunks/framework.js',
  '/_next/static/chunks/main-app.js',
  '/_next/static/chunks/pages/_app.js',
  '/_next/static/chunks/pages/_document.js',
  '/_next/static/chunks/pages/main.js'
]

// API routes to cache
const API_ROUTES = [
  '/api/auth/login',
  '/api/orders',
  '/api/courier/next-order',
  '/api/customers',
  '/api/health'
]

// Cache strategies
const CACHE_STRATEGIES = {
  static: 'cacheFirst',
  api: 'networkFirst'
}

// Install event
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...')
  
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS.map(asset => new Request(asset, { cache: 'reload' })))
    }),
    caches.open(DYNAMIC_CACHE_NAME).then((cache) => {
      return cache.addAll(API_ROUTES.map(route => new Request(route, { cache: 'reload' })))
    })
  ).then(() => {
    console.log('[SW] Service worker installed successfully')
    self.skipWaiting()
  })
})

// Activate event
self.addEventListener('activate', (event) => {
  console.log('[SW] Service worker activating...')
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME && name !== STATIC_CACHE_NAME && name !== DYNAMIC_CACHE_NAME)
          .map(name => caches.delete(name))
      )
    })
  ).then(() => {
    console.log('[SW] Service worker activated')
  })
})

// Fetch event with caching strategy
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return fetch(request)
  }
  
  // Skip external requests
  if (url.origin !== self.location.origin) {
    return fetch(request)
  }
  
  // Determine cache strategy
  const isStaticAsset = STATIC_ASSETS.some(asset => url.pathname === asset)
  const isAPIRoute = API_ROUTES.some(route => url.pathname.startsWith(route))
  
  const cacheName = isStaticAsset ? STATIC_CACHE_NAME : DYNAMIC_CACHE_NAME
  const cacheStrategy = isStaticAsset ? CACHE_STRATEGIES.static : CACHE_STRATEGIES.api
  
  event.respondWith(
    caches.open(cacheName).then((cache) => {
      return cache.match(request).then((cachedResponse) => {
        // Return cached response if available and valid
        if (cachedResponse && isStaticAsset) {
          // Check if cached response is still valid (not expired)
          const cachedDate = cachedResponse.headers.get('date')
          const now = new Date()
          const maxAge = isStaticAsset ? 365 * 24 * 60 * 60 * 1000 : 5 * 60 * 1000 // 1 year for static, 5 minutes for API
          
          if (cachedDate && (now.getTime() - new Date(cachedDate).getTime()) < maxAge * 1000) {
            console.log(`[SW] Serving from cache: ${request.url}`)
            return cachedResponse
          }
        }
        
        // For static assets with cache-first strategy
        if (isStaticAsset && cacheStrategy === 'cacheFirst') {
          const networkPromise = fetch(request.clone())
          const cachePromise = cache.match(request)
          
          return Promise.race([
            networkPromise.then((response) => {
              // Cache the successful network response
              if (response.ok) {
                cache.put(request, response.clone())
              }
              return response
            }),
            cachePromise.then((cachedResponse) => {
              if (cachedResponse) {
                console.log(`[SW] Serving from cache: ${request.url}`)
                return cachedResponse
              }
              // If no cache, fall back to network
              return networkPromise
            })
          ]).catch((error) => {
            console.error('[SW] Cache-first strategy failed:', error)
            return fetch(request)
          })
        }
        
        // For API routes with network-first strategy
        if (isAPIRoute && cacheStrategy === 'networkFirst') {
          const networkPromise = fetch(request.clone())
          
          return networkPromise.then((response) => {
            // Cache successful network responses
            if (response.ok) {
              const responseToCache = response.clone()
              cache.put(request, responseToCache)
            }
            return response
          }).catch((error) => {
            // Try cache if network fails
            return cache.match(request).then((cachedResponse) => {
              if (cachedResponse) {
                console.log(`[SW] Network failed, serving from cache: ${request.url}`)
                return cachedResponse
              }
              throw error
            })
          })
        }
        
        // Default: fetch from network
        return fetch(request)
      })
    }).catch((error) => {
      console.error('[SW] Cache error:', error)
      return fetch(request)
    })
  )
})

// Background sync for offline data
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered')
  
  event.waitUntil(
    self.registration.sync.register('orders-sync').then((syncRegistration) => {
      syncRegistration.addEventListener('sync', (syncEvent) => {
        console.log('[SW] Syncing orders...')
        
        // Handle offline orders sync
        syncEvent.waitUntil(
          caches.open(DYNAMIC_CACHE_NAME).then((cache) => {
            return cache.keys().then((keys) => {
              return Promise.all(
                keys.map(key => cache.delete(key))
              )
            })
          }).then(() => {
            console.log('[SW] Cleared orders cache')
            
            // Fetch latest orders when online
            return fetch('/api/orders', {
              headers: { 'Cache-Control': 'no-cache' }
            }).then((response) => {
              if (response.ok) {
                return response.json().then((orders) => {
                  return cache.put('/api/orders', new Response(JSON.stringify(orders), {
                    headers: { 'Cache-Control': 'max-age=300' }
                  }))
                })
              }
            })
          })
        )
      })
    })
  ).catch((error) => {
    console.error('[SW] Sync error:', error)
  })
})

// Push notification handler
self.addEventListener('push', (event) => {
  console.log('[SW] Push notification received:', event)
  
  const options = {
    body: {
      title: 'Z.ai Update',
      body: event.data?.message || 'New update available',
      icon: '/logo.svg',
      badge: '/badge-icon.png',
      tag: 'z-ai-update',
      renotify: true,
      requireInteraction: true,
      actions: [
        {
          action: 'view',
          title: 'View Update',
          icon: '/logo.svg'
        },
        {
          action: 'dismiss',
          title: 'Dismiss',
          icon: '/logo.svg'
        }
      ]
    },
    vibrate: [200, 100, 200],
    data: event.data
  }
  
  event.waitUntil(
    self.registration.showNotification(options)
  ).then((result) => {
    console.log('[SW] Notification shown:', result)
  }).catch((error) => {
    console.error('[SW] Notification error:', error)
  })
})

// Message handler for client communication
self.addEventListener('message', (event) => {
  const { type, data } = event.data
  
  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting()
      break
      
    case 'GET_VERSION':
      event.ports[0].postMessage({ version: CACHE_VERSION })
      break
      
    case 'CACHE_UPDATED':
      console.log('[SW] Cache updated from client')
      break
      
    case 'FORCE_REFRESH':
      clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.navigate(client.url)
        })
      })
      break
      
    default:
      console.log('[SW] Unknown message type:', type)
  }
})

// Cleanup old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      const oldCaches = cacheNames.filter(name => 
        name !== CACHE_NAME && 
        name !== STATIC_CACHE_NAME && 
        name !== DYNAMIC_CACHE_NAME
      )
      
      return Promise.all(
        oldCaches.map(name => caches.delete(name))
      )
    }).then(() => {
      console.log('[SW] Cleaned up old caches')
    })
  )
})

// Network status monitoring
self.addEventListener('online', () => {
  console.log('[SW] Device is online')
  clients.matchAll().then((clients) => {
    clients.forEach((client) => {
      client.postMessage({ type: 'ONLINE_STATUS', online: true })
    })
  })
})

self.addEventListener('offline', () => {
  console.log('[SW] Device is offline')
  clients.matchAll().then((clients) => {
    clients.forEach((client) => {
      client.postMessage({ type: 'ONLINE_STATUS', online: false })
    })
  })
})