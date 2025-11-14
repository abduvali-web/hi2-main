-- Performance optimization indexes for delivery management system
-- Run this migration to add indexes for frequently queried fields

-- Orders table indexes
CREATE INDEX IF NOT EXISTS idx_orders_customer_status ON orders(customerId, orderStatus);
CREATE INDEX IF NOT EXISTS idx_orders_admin_created ON orders(adminId, createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_date_status ON orders(deliveryDate, orderStatus);
CREATE INDEX IF NOT EXISTS idx_orders_courier_status ON orders(courierId, orderStatus) WHERE courierId IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(paymentStatus);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_date ON orders(deliveryDate);

-- Composite index for order listing with filters
CREATE INDEX IF NOT EXISTS idx_orders_list_filter ON orders(orderStatus, deliveryDate DESC, createdAt DESC);

-- Admin table indexes
CREATE INDEX IF NOT EXISTS idx_admins_role_active ON admins(role, isActive);
CREATE INDEX IF NOT EXISTS idx_admins_created_by ON admins(createdBy) WHERE createdBy IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_admins_email_active ON admins(email, isActive);

-- Customer table indexes
CREATE INDEX IF NOT EXISTS idx_customers_active ON customers(isActive);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_created ON customers(createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_customers_order_pattern ON customers(orderPattern) WHERE orderPattern IS NOT NULL;

-- Action logs indexes
CREATE INDEX IF NOT EXISTS idx_action_logs_admin_created ON action_logs(adminId, createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_action_logs_entity ON action_logs(entityType, entityId);
CREATE INDEX IF NOT EXISTS idx_action_logs_created ON action_logs(createdAt DESC);

-- Composite index for admin activity tracking
CREATE INDEX IF NOT EXISTS idx_action_logs_admin_entity_created ON action_logs(adminId, entityType, createdAt DESC);

-- Event dispatches indexes
CREATE INDEX IF NOT EXISTS idx_event_dispatches_order ON event_dispatches(orderId);
CREATE INDEX IF NOT EXISTS idx_event_dispatches_name ON event_dispatches(eventName);
CREATE INDEX IF NOT EXISTS idx_event_dispatches_created ON event_dispatches(createdAt DESC);

-- Partial indexes for common queries
CREATE INDEX IF NOT EXISTS idx_orders_pending ON orders(orderStatus, createdAt DESC) WHERE orderStatus = 'PENDING';
CREATE INDEX IF NOT EXISTS idx_orders_in_delivery ON orders(orderStatus, deliveryDate) WHERE orderStatus = 'IN_DELIVERY';
CREATE INDEX IF NOT EXISTS idx_orders_delivered_today ON orders(deliveredAt) WHERE deliveredAt >= date('now');

-- Interface config indexes
CREATE INDEX IF NOT EXISTS idx_interface_configs_admin ON interface_configs(adminId);

-- Analyze tables for query optimizer
ANALYZE admins;
ANALYZE customers;
ANALYZE orders;
ANALYZE action_logs;
ANALYZE event_dispatches;
ANALYZE interface_configs;

-- Create triggers for maintaining data integrity and performance
CREATE TRIGGER IF NOT EXISTS update_order_updated_at
AFTER UPDATE ON orders
BEGIN
  UPDATE orders SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_customer_updated_at
AFTER UPDATE ON customers
BEGIN
  UPDATE customers SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_admin_updated_at
AFTER UPDATE ON admins
BEGIN
  UPDATE admins SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Create views for common complex queries
CREATE VIEW IF NOT EXISTS order_summary AS
SELECT 
  o.id,
  o.orderNumber,
  o.orderStatus,
  o.paymentStatus,
  o.deliveryDate,
  o.createdAt,
  c.name as customerName,
  c.phone as customerPhone,
  a.name as adminName,
  courier.name as courierName
FROM orders o
LEFT JOIN customers c ON o.customerId = c.id
LEFT JOIN admins a ON o.adminId = a.id
LEFT JOIN admins courier ON o.courierId = courier.id;

CREATE VIEW IF NOT EXISTS daily_order_stats AS
SELECT 
  DATE(deliveryDate) as date,
  COUNT(*) as totalOrders,
  COUNT(CASE WHEN orderStatus = 'DELIVERED' THEN 1 END) as deliveredOrders,
  COUNT(CASE WHEN orderStatus = 'PENDING' THEN 1 END) as pendingOrders,
  COUNT(CASE WHEN orderStatus = 'IN_DELIVERY' THEN 1 END) as inDeliveryOrders,
  SUM(calories) as totalCalories,
  AVG(calories) as avgCalories
FROM orders
GROUP BY DATE(deliveryDate)
ORDER BY date DESC;

CREATE VIEW IF NOT EXISTS admin_performance AS
SELECT 
  a.id,
  a.name,
  a.role,
  COUNT(o.id) as totalOrders,
  COUNT(CASE WHEN o.orderStatus = 'DELIVERED' THEN 1 END) as deliveredOrders,
  COUNT(CASE WHEN o.orderStatus = 'FAILED' THEN 1 END) as failedOrders,
  AVG(CASE WHEN o.orderStatus = 'DELIVERED' 
    THEN (julianday(o.deliveredAt) - julianday(o.createdAt)) 
    ELSE NULL 
  END) as avgDeliveryDays
FROM admins a
LEFT JOIN orders o ON a.id = o.adminId
GROUP BY a.id, a.name, a.role;

-- Create stored procedures for common operations
CREATE PROCEDURE IF NOT EXISTS get_customer_orders(IN customerId TEXT, IN limitCount INTEGER DEFAULT 10)
BEGIN
  SELECT 
    o.*,
    c.name as customerName,
    c.phone as customerPhone,
    a.name as adminName
  FROM orders o
  JOIN customers c ON o.customerId = c.id
  JOIN admins a ON o.adminId = a.id
  WHERE o.customerId = customerId
  ORDER BY o.createdAt DESC
  LIMIT limitCount;
END;

CREATE PROCEDURE IF NOT EXISTS get_admin_stats(IN adminId TEXT, IN startDate TEXT, IN endDate TEXT)
BEGIN
  SELECT 
    COUNT(*) as totalOrders,
    COUNT(CASE WHEN orderStatus = 'DELIVERED' THEN 1 END) as deliveredOrders,
    COUNT(CASE WHEN orderStatus = 'PENDING' THEN 1 END) as pendingOrders,
    COUNT(CASE WHEN orderStatus = 'IN_DELIVERY' THEN 1 END) as inDeliveryOrders,
    SUM(calories) as totalCalories,
    AVG(calories) as avgCalories
  FROM orders
  WHERE adminId = adminId
    AND createdAt >= startDate
    AND createdAt <= endDate;
END;

-- Add comments for documentation
COMMENT ON INDEX idx_orders_customer_status IS 'Index for filtering orders by customer and status';
COMMENT ON INDEX idx_orders_admin_created IS 'Index for admin order history';
COMMENT ON INDEX idx_orders_delivery_date_status IS 'Index for date-based order filtering';
COMMENT ON INDEX idx_admins_role_active IS 'Index for admin role and status filtering';
COMMENT ON INDEX idx_customers_active IS 'Index for active customer filtering';
COMMENT ON INDEX idx_action_logs_admin_created IS 'Index for admin activity tracking';
COMMENT ON VIEW order_summary IS 'Pre-computed view for order listing with joins';
COMMENT ON VIEW daily_order_stats IS 'Daily aggregated order statistics';
COMMENT ON VIEW admin_performance IS 'Admin performance metrics';