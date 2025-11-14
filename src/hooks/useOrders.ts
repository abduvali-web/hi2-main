/**
 * Enhanced orders hook with comprehensive state management
 * Provides order fetching, filtering, pagination, and real-time updates
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useDataFetch } from './useDataFetch'
import { orderService } from '@/services'
import { OrderFilters, CreateOrderData, OrderWithCustomer } from '@/services/order.service'
import { toast } from 'sonner'

export interface UseOrdersOptions {
  initialFilters?: OrderFilters
  autoRefresh?: boolean
  refreshInterval?: number
  showToast?: boolean
}

export interface OrdersState {
  orders: OrderWithCustomer[]
  isLoading: boolean
  error: string | null
  pagination: {
    page: number
    limit: number
    total: number
    hasMore: boolean
    nextCursor?: string
  }
  filters: OrderFilters
  selectedOrder: OrderWithCustomer | null
}

/**
 * Custom hook for order management with filtering and pagination
 */
export function useOrders(options: UseOrdersOptions = {}) {
  const {
    initialFilters = {},
    autoRefresh = false,
    refreshInterval = 30000, // 30 seconds
    showToast = true
  } = options

  const [state, setState] = useState<OrdersState>({
    orders: [],
    isLoading: false,
    error: null,
    pagination: {
      page: 1,
      limit: 50,
      total: 0,
      hasMore: false
    },
    filters: initialFilters,
    selectedOrder: null
  })

  /**
   * Fetch orders with current filters and pagination
   */
  const { 
    data: ordersData,
    isLoading,
    error,
    refetch 
  } = useDataFetch(
    () => orderService.getOrders({
      page: state.pagination.page,
      limit: state.pagination.limit,
      cursor: state.pagination.nextCursor,
      filters: state.filters,
      userRole: getCurrentUserRole()
    }),
    [state.pagination.page, state.pagination.limit, state.filters],
    {
      cacheKey: 'orders',
      cacheTTL: 5 * 60 * 1000, // 5 minutes
      onSuccess: (data) => {
        if (data?.data) {
          setState(prev => ({
            ...prev,
            orders: data.data,
            pagination: {
              ...prev.pagination,
              ...data.metadata
            },
            error: null
          }))
        }
      },
      onError: (error) => {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: error.message
        }))
        if (showToast) {
          toast.error('Ошибка загрузки заказов')
        }
      }
    }
  )

  /**
   * Update filters and reset pagination
   */
  const updateFilters = useCallback((newFilters: OrderFilters) => {
    setState(prev => ({
      ...prev,
      filters: newFilters,
      pagination: {
        ...prev.pagination,
        page: 1,
        nextCursor: undefined
      }
    }))
  }, [])

  /**
   * Load more orders (pagination)
   */
  const loadMore = useCallback(() => {
    if (state.pagination.hasMore && !isLoading) {
      setState(prev => ({
        ...prev,
        pagination: {
          ...prev.pagination,
          page: prev.pagination.page + 1
        }
      }))
    }
  }, [state.pagination.hasMore, isLoading])

  /**
   * Create new order
   */
  const createOrder = useCallback(async (orderData: CreateOrderData) => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }))

      const result = await orderService.createOrder(orderData)

      if (result.success && result.data) {
        setState(prev => ({
          ...prev,
          orders: [result.data, ...prev.orders],
          isLoading: false
        }))

        if (showToast) {
          toast.success('Заказ успешно создан')
        }

        return result.data
      } else {
        throw new Error(result.error || 'Failed to create order')
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to create order'
      }))

      if (showToast) {
        toast.error('Ошибка создания заказа')
      }

      throw error
    }
  }, [showToast])

  /**
   * Update order status
   */
  const updateOrderStatus = useCallback(async (
    orderId: string,
    status: 'PENDING' | 'IN_DELIVERY' | 'PAUSED' | 'DELIVERED' | 'FAILED'
  ) => {
    try {
      const result = await orderService.updateOrderStatus(orderId, status)

      if (result.success && result.data) {
        setState(prev => ({
          ...prev,
          orders: prev.orders.map(order =>
            order.id === orderId ? result.data! : order
          ),
          isLoading: false
        }))

        if (showToast) {
          toast.success('Статус заказа обновлен')
        }

        return result.data
      } else {
        throw new Error(result.error || 'Failed to update order status')
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to update order status'
      }))

      if (showToast) {
        toast.error('Ошибка обновления статуса')
      }

      throw error
    }
  }, [showToast])

  /**
   * Select order for details/editing
   */
  const selectOrder = useCallback((order: OrderWithCustomer | null) => {
    setState(prev => ({ ...prev, selectedOrder: order }))
  }, [])

  /**
   * Clear selected order
   */
  const clearSelectedOrder = useCallback(() => {
    setState(prev => ({ ...prev, selectedOrder: null }))
  }, [])

  /**
   * Reset all state
   */
  const reset = useCallback(() => {
    setState({
      orders: [],
      isLoading: false,
      error: null,
      pagination: {
        page: 1,
        limit: 50,
        total: 0,
        hasMore: false
      },
      filters: initialFilters,
      selectedOrder: null
    })
  }, [initialFilters])

  /**
   * Get filtered orders based on current filters
   */
  const filteredOrders = useMemo(() => {
    if (!state.filters || Object.keys(state.filters).length === 0) {
      return state.orders
    }

    return state.orders.filter(order => {
      // Status filters
      if (state.filters.successful && order.orderStatus !== 'DELIVERED') return false
      if (state.filters.failed && order.orderStatus !== 'FAILED') return false
      if (state.filters.pending && order.orderStatus !== 'PENDING') return false
      if (state.filters.inDelivery && order.orderStatus !== 'IN_DELIVERY') return false

      // Payment filters
      if (state.filters.prepaid && !order.isPrepaid) return false
      if (state.filters.unpaid && order.paymentStatus !== 'UNPAID') return false
      if (state.filters.card && order.paymentMethod !== 'CARD') return false
      if (state.filters.cash && order.paymentMethod !== 'CASH') return false

      // Calories filters
      if (state.filters.calories1200 && order.calories !== 1200) return false
      if (state.filters.calories1600 && order.calories !== 1600) return false
      if (state.filters.calories2000 && order.calories !== 2000) return false
      if (state.filters.calories2500 && order.calories !== 2500) return false
      if (state.filters.calories3000 && order.calories !== 3000) return false

      // Quantity filters
      if (state.filters.singleItem && order.quantity !== 1) return false
      if (state.filters.multiItem && order.quantity === 1) return false

      return true
    })
  }, [state.orders, state.filters])

  /**
   * Auto-refresh effect
   */
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      refetch()
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, refetch])

  /**
   * Update state when data changes
   */
  useEffect(() => {
    if (ordersData?.data) {
      setState(prev => ({
        ...prev,
        orders: ordersData.data,
        isLoading,
        error,
        pagination: {
          ...prev.pagination,
          ...ordersData.metadata
        }
      }))
    }
  }, [ordersData, isLoading, error])

  return {
    ...state,
    orders: filteredOrders,
    updateFilters,
    loadMore,
    createOrder,
    updateOrderStatus,
    selectOrder,
    clearSelectedOrder,
    reset,
    refetch
  }
}

/**
 * Get current user role from localStorage
 */
function getCurrentUserRole(): string {
  try {
    const userStr = localStorage.getItem('user')
    if (!userStr) return 'UNKNOWN'
    
    const user = JSON.parse(userStr)
    return user?.role || 'UNKNOWN'
  } catch {
    return 'UNKNOWN'
  }
}