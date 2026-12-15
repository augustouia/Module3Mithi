-- ============================================================
-- M3 MODULE - INVENTORY SCHEDULING SYSTEM
-- Database: ecommerce (TiDB Cloud / MySQL)
-- Adds: Delivery Schedules, Stock Scheduling, Audit Trail
-- Safe: Only CREATES new tables, uses INSERT IGNORE for seeds
-- Run AFTER m3_core_extensions.sql
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- 1. DELIVERY SCHEDULES (Expected deliveries from merchants/suppliers)
-- ============================================================

CREATE TABLE IF NOT EXISTS `m3_delivery_schedules` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL COMMENT 'DEL-YYYYMMDD-XXXX',
  `merchant_id` BIGINT UNSIGNED NULL COMMENT 'Partner merchant/supplier (users.id)',
  `warehouse_id` BIGINT UNSIGNED NOT NULL COMMENT 'Destination warehouse',
  `status` ENUM(
    'DRAFT',           -- Created, not confirmed
    'CONFIRMED',       -- Merchant confirmed
    'IN_TRANSIT',      -- Shipped, on the way
    'ARRIVING_TODAY',  -- Due today
    'RECEIVED',        -- Fully received
    'PARTIAL',         -- Partially received
    'DELAYED',         -- Past ETA, not received
    'CANCELLED'        -- Cancelled
  ) NOT NULL DEFAULT 'DRAFT',
  `expected_at` DATETIME NOT NULL COMMENT 'Expected arrival date/time',
  `actual_received_at` DATETIME NULL COMMENT 'Actual receipt timestamp',
  `notes` TEXT NULL COMMENT 'Special instructions, tracking #, etc.',
  `created_by` BIGINT UNSIGNED NULL COMMENT 'Created by user (users.id)',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reference` (`reference`),
  KEY `idx_merchant` (`merchant_id`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_status` (`status`),
  KEY `idx_expected_at` (`expected_at`),
  KEY `idx_status_expected` (`status`, `expected_at`),
  CONSTRAINT `fk_m3_del_merchant` FOREIGN KEY (`merchant_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_del_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_m3_del_created_by` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Expected delivery schedules from merchants';

-- Delivery schedule items (products in this delivery)
CREATE TABLE IF NOT EXISTS `m3_delivery_schedule_items` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `delivery_schedule_id` BIGINT NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `expected_qty` INT NOT NULL COMMENT 'Quantity expected',
  `received_qty` INT NOT NULL DEFAULT 0 COMMENT 'Quantity actually received',
  `unit_cost` DECIMAL(12,2) NULL COMMENT 'Cost per unit',
  `lot_number` VARCHAR(64) NULL,
  `expiry_date` DATE NULL,
  `bin_code` VARCHAR(64) NULL COMMENT 'Suggested put-away bin',
  `notes` TEXT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_delivery` (`delivery_schedule_id`),
  KEY `idx_product` (`product_id`),
  CONSTRAINT `fk_m3_deli_delivery` FOREIGN KEY (`delivery_schedule_id`) REFERENCES `m3_delivery_schedules`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_m3_deli_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Items within a delivery schedule';

-- ============================================================
-- 2. STOCK SCHEDULES (When to put stock on sale / make available)
-- ============================================================

CREATE TABLE IF NOT EXISTS `m3_stock_schedules` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL COMMENT 'SCH-YYYYMMDD-XXXX',
  `product_id` BIGINT UNSIGNED NOT NULL,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  `delivery_schedule_id` BIGINT UNSIGNED NULL COMMENT 'Linked delivery (optional)',
  `schedule_type` ENUM(
    'AVAILABLE_ON',      -- Make available on this date
    'PRE_ORDER_START',   -- Start pre-orders
    'PRE_ORDER_END',     -- End pre-orders
    'RESTOCK',           -- Regular restock
    'SEASONAL_START',    -- Seasonal availability start
    'SEASONAL_END',      -- Seasonal availability end
    'PROMO_START',       -- Promotional period start
    'PROMO_END'          -- Promotional period end
  ) NOT NULL,
  `scheduled_at` DATETIME NOT NULL COMMENT 'When to execute',
  `qty_to_make_available` INT NULL COMMENT 'Qty to make available (null = all)',
  `status` ENUM(
    'PENDING',     -- Waiting for scheduled time
    'EXECUTING',   -- Currently being processed
    'COMPLETED',   -- Done
    'FAILED',      -- Error
    'SKIPPED',     -- Manually skipped
    'CANCELLED'    -- Cancelled
  ) NOT NULL DEFAULT 'PENDING',
  `executed_at` DATETIME NULL,
  `executed_by` BIGINT UNSIGNED NULL,
  `failure_reason` TEXT NULL,
  `allowance_days` INT NOT NULL DEFAULT 1 COMMENT 'Days before delivery to schedule availability (e.g., 1 = day before arrival)',
  `notes` TEXT NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reference` (`reference`),
  KEY `idx_product` (`product_id`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_delivery` (`delivery_schedule_id`),
  KEY `idx_scheduled_at` (`scheduled_at`),
  KEY `idx_status_scheduled` (`status`, `scheduled_at`),
  KEY `idx_type_status` (`schedule_type`, `status`),
  CONSTRAINT `fk_m3_sched_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_m3_sched_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_m3_sched_delivery` FOREIGN KEY (`delivery_schedule_id`) REFERENCES `m3_delivery_schedules`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_sched_created_by` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_sched_executed_by` FOREIGN KEY (`executed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Stock availability schedules';

-- ============================================================
-- 3. INVENTORY AUDIT TRAIL (All stock changes with context)
-- ============================================================

CREATE TABLE IF NOT EXISTS `m3_inventory_audit` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL COMMENT 'AUD-YYYYMMDD-XXXX',
  `audit_type` ENUM(
    'STOCK_CHANGE',       -- Quantity changed
    'DELIVERY_RECEIVED',  -- Delivery received
    'DELIVERY_SCHEDULED', -- Delivery scheduled
    'STOCK_SCHEDULED',    -- Stock scheduled for availability
    'MANUAL_ADJUSTMENT',  -- Manual adjustment
    'CYCLE_COUNT',        -- Cycle count variance
    'DAMAGE_RECORDED',    -- Damage recorded
    'EXPIRY_RECORDED',    -- Expiry recorded
    'TRANSFER',           -- Inter-warehouse transfer
    'RESERVATION',        -- Reservation created/updated
    'SYSTEM_SYNC'         -- System synchronization
  ) NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  `bin_id` BIGINT UNSIGNED NULL,
  `lot_number` VARCHAR(64) NULL,
  `qty_before` INT NOT NULL,
  `qty_change` INT NOT NULL COMMENT 'Positive or negative',
  `qty_after` INT NOT NULL,
  `reserved_before` INT NULL,
  `reserved_change` INT NULL,
  `reserved_after` INT NULL,
  `related_entity_type` ENUM(
    'DELIVERY_SCHEDULE',
    'DELIVERY_ITEM',
    'STOCK_SCHEDULE',
    'MOVEMENT',
    'RESERVATION',
    'ALERT',
    'MANUAL'
  ) NULL,
  `related_entity_id` BIGINT UNSIGNED NULL,
  `performed_by` BIGINT UNSIGNED NULL,
  `performed_by_role` VARCHAR(50) NULL,
  `reason` VARCHAR(255) NULL,
  `notes` TEXT NULL,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reference` (`reference`),
  KEY `idx_product` (`product_id`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_audit_type` (`audit_type`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_related` (`related_entity_type`, `related_entity_id`),
  KEY `idx_product_created` (`product_id`, `created_at`),
  CONSTRAINT `fk_m3_audit_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_m3_audit_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_m3_audit_bin` FOREIGN KEY (`bin_id`) REFERENCES `storage_bins`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_audit_performed_by` FOREIGN KEY (`performed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Inventory audit trail';

-- ============================================================
-- 4. STOCK AVAILABILITY VIEW (Real-time availability with in-transit)
-- ============================================================

DROP VIEW IF EXISTS `m3_v_stock_availability`;
CREATE VIEW `m3_v_stock_availability` AS
SELECT
  p.`id` AS product_id,
  p.`m3_sku` AS sku,
  p.`name` AS product_name,
  p.`m3_uom` AS uom,
  w.`id` AS warehouse_id,
  w.`code` AS warehouse_code,
  w.`name` AS warehouse_name,
  -- Current physical stock
  COALESCE(i.`m3_physical`, i.`quantity`, 0) AS physical_stock,
  COALESCE(i.`m3_reserved`, i.`reserved`, 0) AS reserved_stock,
  COALESCE(i.`m3_damaged`, 0) AS damaged_stock,
  -- Available = physical - reserved - damaged
  GREATEST(COALESCE(i.`m3_physical`, i.`quantity`, 0) - COALESCE(i.`m3_reserved`, i.`reserved`, 0) - COALESCE(i.`m3_damaged`, 0), 0) AS available_stock,
  -- In-transit (confirmed deliveries not yet received)
  COALESCE((
    SELECT SUM(di.`expected_qty` - di.`received_qty`)
    FROM `m3_delivery_schedule_items` di
    JOIN `m3_delivery_schedules` ds ON di.`delivery_schedule_id` = ds.`id`
    WHERE di.`product_id` = p.`id`
      AND ds.`warehouse_id` = w.`id`
      AND ds.`status` IN ('CONFIRMED', 'IN_TRANSIT', 'ARRIVING_TODAY')
  ), 0) AS in_transit_qty,
  -- Expected delivery date (nearest)
  (
    SELECT MIN(ds.`expected_at`)
    FROM `m3_delivery_schedule_items` di
    JOIN `m3_delivery_schedules` ds ON di.`delivery_schedule_id` = ds.`id`
    WHERE di.`product_id` = p.`id`
      AND ds.`warehouse_id` = w.`id`
      AND ds.`status` IN ('CONFIRMED', 'IN_TRANSIT', 'ARRIVING_TODAY')
  ) AS next_expected_delivery,
  -- Pending schedules (stock to become available)
  COALESCE((
    SELECT SUM(s.`qty_to_make_available`)
    FROM `m3_stock_schedules` s
    WHERE s.`product_id` = p.`id`
      AND s.`warehouse_id` = w.`id`
      AND s.`status` = 'PENDING'
      AND s.`scheduled_at` > NOW()
  ), 0) AS pending_schedule_qty,
  -- Reorder info
  p.`m3_reorder_point` AS reorder_point,
  p.`m3_reorder_qty` AS reorder_qty,
  -- Stock status
  CASE
    WHEN GREATEST(COALESCE(i.`m3_physical`, i.`quantity`, 0) - COALESCE(i.`m3_reserved`, i.`reserved`, 0) - COALESCE(i.`m3_damaged`, 0), 0) <= 0 THEN 'OUT_OF_STOCK'
    WHEN GREATEST(COALESCE(i.`m3_physical`, i.`quantity`, 0) - COALESCE(i.`m3_reserved`, i.`reserved`, 0) - COALESCE(i.`m3_damaged`, 0), 0) <= COALESCE(p.`m3_reorder_point`, 10) THEN 'LOW_STOCK'
    ELSE 'IN_STOCK'
  END AS stock_status,
  -- Advisory: should we list if delivery arriving soon?
  CASE
    WHEN GREATEST(COALESCE(i.`m3_physical`, i.`quantity`, 0) - COALESCE(i.`m3_reserved`, i.`reserved`, 0) - COALESCE(i.`m3_damaged`, 0), 0) <= 0
      AND (
        SELECT MIN(ds.`expected_at`)
        FROM `m3_delivery_schedule_items` di
        JOIN `m3_delivery_schedules` ds ON di.`delivery_schedule_id` = ds.`id`
        WHERE di.`product_id` = p.`id`
          AND ds.`warehouse_id` = w.`id`
          AND ds.`status` IN ('CONFIRMED', 'IN_TRANSIT', 'ARRIVING_TODAY')
      ) <= DATE_ADD(NOW(), INTERVAL 1 DAY)
    THEN 'LIST_SOON_DELIVERY_TOMORROW'
    WHEN GREATEST(COALESCE(i.`m3_physical`, i.`quantity`, 0) - COALESCE(i.`m3_reserved`, i.`reserved`, 0) - COALESCE(i.`m3_damaged`, 0), 0) <= 0
    THEN 'DO_NOT_LIST_OUT_OF_STOCK'
    ELSE 'OK_TO_LIST'
  END AS listing_advice
FROM `products` p
JOIN `warehouses` w ON w.`m3_is_active` = 1
LEFT JOIN `inventory` i ON i.`product_id` = p.`id` AND i.`warehouse_id` = w.`id`
WHERE p.`status` = 'active'
  AND w.`m3_is_active` = 1;

-- ============================================================
-- 5. DELIVERY SCHEDULE VIEW (With merchant info)
-- ============================================================

DROP VIEW IF EXISTS `m3_v_delivery_schedules`;
CREATE VIEW `m3_v_delivery_schedules` AS
SELECT
  ds.*,
  u.`name` AS merchant_name,
  u.`email` AS merchant_email,
  u.`phone` AS merchant_phone,
  wh.`code` AS warehouse_code,
  wh.`name` AS warehouse_name,
  -- Item summary
  (SELECT COUNT(*) FROM `m3_delivery_schedule_items` WHERE `delivery_schedule_id` = ds.`id`) AS item_count,
  (SELECT SUM(`expected_qty`) FROM `m3_delivery_schedule_items` WHERE `delivery_schedule_id` = ds.`id`) AS total_expected_qty,
  (SELECT SUM(`received_qty`) FROM `m3_delivery_schedule_items` WHERE `delivery_schedule_id` = ds.`id`) AS total_received_qty,
  -- Days until expected
  DATEDIFF(ds.`expected_at`, NOW()) AS days_until_expected,
  -- Status badge
  CASE
    WHEN ds.`status` = 'IN_TRANSIT' AND ds.`expected_at` < NOW() THEN 'OVERDUE'
    WHEN ds.`status` = 'ARRIVING_TODAY' THEN 'TODAY'
    WHEN ds.`status` = 'IN_TRANSIT' AND ds.`expected_at` <= DATE_ADD(NOW(), INTERVAL 1 DAY) THEN 'TOMORROW'
    WHEN ds.`status` = 'IN_TRANSIT' AND ds.`expected_at` <= DATE_ADD(NOW(), INTERVAL 3 DAY) THEN 'THIS_WEEK'
    ELSE ds.`status`
  END AS display_status
FROM `m3_delivery_schedules` ds
LEFT JOIN `users` u ON ds.`merchant_id` = u.`id`
LEFT JOIN `warehouses` wh ON ds.`warehouse_id` = wh.`id`;

-- ============================================================
-- SAFE SEEDS (INSERT IGNORE)
-- ============================================================

-- Sample delivery schedule (INSERT IGNORE)
INSERT IGNORE INTO `m3_delivery_schedules`
  (`reference`, `merchant_id`, `warehouse_id`, `status`, `expected_at`, `created_by`, `notes`)
VALUES
  ('DEL-20261220-0001', 1, 1, 'CONFIRMED', '2026-12-21 10:00:00', 1, 'Regular restock from main supplier'),
  ('DEL-20261222-0002', 3, 1, 'IN_TRANSIT', '2026-12-22 14:00:00', 1, 'Urgent restock - low stock items'),
  ('DEL-20261225-0003', 4, 1, 'DRAFT', '2026-12-25 09:00:00', 1, 'Seasonal stock for holidays');

-- Sample delivery items
INSERT IGNORE INTO `m3_delivery_schedule_items`
  (`delivery_schedule_id`, `product_id`, `expected_qty`, `unit_cost`, `lot_number`, `bin_code`)
VALUES
  (1, 42, 50, 399.00, 'LOT-202612-BARONG', 'A-01-01-01'),
  (1, 48, 100, 882.00, 'LOT-202612-DURIAN', 'A-01-02-01'),
  (2, 42, 30, 399.00, 'LOT-202612-BARONG-2', 'A-01-01-01'),
  (2, 55, 20, 200.00, 'LOT-202612-BAG', 'B-01-01-01');

-- Sample stock schedules (1 day before delivery arrival)
INSERT IGNORE INTO `m3_stock_schedules`
  (`reference`, `product_id`, `warehouse_id`, `delivery_schedule_id`, `schedule_type`, `scheduled_at`, `allowance_days`, `created_by`)
VALUES
  ('SCH-20261220-0001', 42, 1, 1, 'AVAILABLE_ON', '2026-12-20 08:00:00', 1, 1),
  ('SCH-20261220-0002', 48, 1, 1, 'AVAILABLE_ON', '2026-12-20 08:00:00', 1, 1),
  ('SCH-20261221-0003', 42, 1, 2, 'AVAILABLE_ON', '2026-12-21 08:00:00', 1, 1);

-- ============================================================
-- VERIFICATION
-- ============================================================

SET FOREIGN_KEY_CHECKS = 1;

-- Verify tables created
SHOW TABLES LIKE 'm3_delivery_%';
SHOW TABLES LIKE 'm3_stock_%';
SHOW TABLES LIKE 'm3_inventory_audit';

-- Verify views
SHOW FULL TABLES WHERE Table_type = 'VIEW' AND Tables_in_ecommerce LIKE 'm3_v_%';

-- Verify counts
SELECT 'm3_delivery_schedules' AS table_name, COUNT(*) AS count FROM m3_delivery_schedules
UNION ALL SELECT 'm3_delivery_schedule_items', COUNT(*) FROM m3_delivery_schedule_items
UNION ALL SELECT 'm3_stock_schedules', COUNT(*) FROM m3_stock_schedules
UNION ALL SELECT 'm3_inventory_audit', COUNT(*) FROM m3_inventory_audit;

SELECT 'M3 Inventory Scheduling System installed successfully!' AS status;