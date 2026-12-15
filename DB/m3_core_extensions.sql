-- ============================================================
-- M3 MODULE - CORE TABLE EXTENSIONS + NEW TABLES
-- Database: ecommerce (TiDB Cloud / MySQL)
-- Adds M3 columns to core tables + creates M3-only tables
-- Safe: Only ADDs columns, uses INSERT IGNORE for seeds
-- Run AFTER mithi_v2.sql is imported
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- STEP 1: EXTEND CORE TABLES WITH M3 COLUMNS
-- ============================================================

-- 1.1 warehouses: Add M3-specific fields
ALTER TABLE `warehouses`
  ADD COLUMN IF NOT EXISTS `m3_contact_name` VARCHAR(255) NULL COMMENT 'M3: Warehouse contact person',
  ADD COLUMN IF NOT EXISTS `m3_capacity_m3` INT NULL COMMENT 'M3: Capacity in cubic meters',
  ADD COLUMN IF NOT EXISTS `m3_capacity_pallets` INT NULL COMMENT 'M3: Capacity in pallets',
  ADD COLUMN IF NOT EXISTS `m3_timezone` VARCHAR(50) NULL DEFAULT 'Asia/Manila' COMMENT 'M3: Warehouse timezone',
  ADD COLUMN IF NOT EXISTS `m3_is_active` TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'M3: Active status for WMS';

-- Update existing warehouse with M3 defaults
UPDATE `warehouses` SET
  `m3_contact_name` = COALESCE(`contact_name`, 'Warehouse Lead'),
  `m3_capacity_m3` = COALESCE(`capacity_cubic_meters`, 4800),
  `m3_capacity_pallets` = COALESCE(`capacity_pallets`, 360),
  `m3_timezone` = COALESCE(`timezone`, 'Asia/Manila'),
  `m3_is_active` = COALESCE(`is_active`, 1)
WHERE `m3_contact_name` IS NULL;

-- 1.2 products: Add M3 inventory fields
ALTER TABLE `products`
  ADD COLUMN IF NOT EXISTS `m3_sku` VARCHAR(64) NULL COMMENT 'M3: WMS SKU (can differ from slug)',
  ADD COLUMN IF NOT EXISTS `m3_reorder_point` INT NULL COMMENT 'M3: Reorder threshold',
  ADD COLUMN IF NOT EXISTS `m3_reorder_qty` INT NULL COMMENT 'M3: Reorder quantity',
  ADD COLUMN IF NOT EXISTS `m3_avg_cost` DECIMAL(12,2) NULL COMMENT 'M3: Average cost',
  ADD COLUMN IF NOT EXISTS `m3_abc` ENUM('A','B','C') NULL COMMENT 'M3: ABC classification',
  ADD COLUMN IF NOT EXISTS `m3_uom` ENUM('PCS','BOX','PALLET','KG','L','M') NULL DEFAULT 'PCS' COMMENT 'M3: Unit of measure',
  ADD COLUMN IF NOT EXISTS `m3_lot_number` VARCHAR(64) NULL COMMENT 'M3: Lot number',
  ADD COLUMN IF NOT EXISTS `m3_expiry_date` DATE NULL COMMENT 'M3: Expiry date';

-- Add indexes for M3 columns
CREATE INDEX IF NOT EXISTS `idx_products_m3_sku` ON `products`(`m3_sku`);
CREATE INDEX IF NOT EXISTS `idx_products_m3_abc` ON `products`(`m3_abc`);

-- 1.3 storage_bins: Add M3 bin type fields
ALTER TABLE `storage_bins`
  ADD COLUMN IF NOT EXISTS `m3_type` ENUM('STANDARD','BULK','COLD_STORAGE','HAZMAT','QUARANTINE','PICKING','PACKING') NULL DEFAULT 'STANDARD' COMMENT 'M3: Bin type',
  ADD COLUMN IF NOT EXISTS `m3_occupancy` INT NULL DEFAULT 0 COMMENT 'M3: Occupancy percentage',
  ADD COLUMN IF NOT EXISTS `m3_volume_m3` DECIMAL(10,2) NULL DEFAULT 0 COMMENT 'M3: Volume in cubic meters',
  ADD COLUMN IF NOT EXISTS `m3_max_weight_kg` INT NULL DEFAULT 800 COMMENT 'M3: Max weight capacity',
  ADD COLUMN IF NOT EXISTS `m3_max_units` INT NULL DEFAULT 200 COMMENT 'M3: Max unit capacity',
  ADD COLUMN IF NOT EXISTS `m3_is_pickable` TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'M3: Is pickable location';

-- Update existing bins with M3 defaults
UPDATE `storage_bins` SET
  `m3_type` = COALESCE(`m3_type`, 'STANDARD'),
  `m3_occupancy` = COALESCE(`m3_occupancy`, 0),
  `m3_volume_m3` = COALESCE(`m3_volume_m3`, 120),
  `m3_max_weight_kg` = COALESCE(`max_weight_kg`, 800),
  `m3_max_units` = COALESCE(`max_units`, 200),
  `m3_is_pickable` = COALESCE(`is_pickable`, 1)
WHERE `m3_type` IS NULL;

-- 1.4 inventory: Add M3 stock fields (if not exists)
ALTER TABLE `inventory`
  ADD COLUMN IF NOT EXISTS `m3_physical` INT NULL DEFAULT 0 COMMENT 'M3: Physical quantity',
  ADD COLUMN IF NOT EXISTS `m3_reserved` INT NULL DEFAULT 0 COMMENT 'M3: Reserved quantity',
  ADD COLUMN IF NOT EXISTS `m3_damaged` INT NULL DEFAULT 0 COMMENT 'M3: Damaged quantity',
  ADD COLUMN IF NOT EXISTS `m3_bin_code` VARCHAR(64) NULL COMMENT 'M3: Bin code reference',
  ADD COLUMN IF NOT EXISTS `m3_lot_number` VARCHAR(64) NULL COMMENT 'M3: Lot number',
  ADD COLUMN IF NOT EXISTS `m3_expiry_date` DATE NULL COMMENT 'M3: Expiry date';

-- Sync existing inventory to M3 fields
UPDATE `inventory` SET
  `m3_physical` = COALESCE(`m3_physical`, `quantity`),
  `m3_reserved` = COALESCE(`m3_reserved`, `reserved`),
  `m3_damaged` = COALESCE(`m3_damaged`, 0)
WHERE `m3_physical` IS NULL;

-- 1.5 low_stock_alerts: Add M3 alert fields
ALTER TABLE `low_stock_alerts`
  ADD COLUMN IF NOT EXISTS `m3_priority` ENUM('LOW','MEDIUM','HIGH','CRITICAL') NULL DEFAULT 'MEDIUM' COMMENT 'M3: Alert priority',
  ADD COLUMN IF NOT EXISTS `m3_acknowledged_by` BIGINT UNSIGNED NULL COMMENT 'M3: Acknowledged by user',
  ADD COLUMN IF NOT EXISTS `m3_acknowledged_at` TIMESTAMP NULL COMMENT 'M3: Acknowledged timestamp',
  ADD COLUMN IF NOT EXISTS `m3_resolved_by` BIGINT UNSIGNED NULL COMMENT 'M3: Resolved by user',
  ADD COLUMN IF NOT EXISTS `m3_resolved_at` TIMESTAMP NULL COMMENT 'M3: Resolved timestamp';

-- ============================================================
-- STEP 2: CREATE M3-ONLY TABLES (don't exist in core)
-- ============================================================

-- 2.1 m3_movements: Stock movement ledger
CREATE TABLE IF NOT EXISTS `m3_movements` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL,
  `type` VARCHAR(64) NOT NULL,
  `reference_type` VARCHAR(64) NOT NULL,
  `reference_number` VARCHAR(64) NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  `from_bin_id` BIGINT UNSIGNED NULL,
  `to_bin_id` BIGINT UNSIGNED NULL,
  `qty_before` INT NOT NULL,
  `qty_delta` INT NOT NULL,
  `qty_after` INT NOT NULL,
  `performed_by` VARCHAR(255) NOT NULL,
  `role` ENUM('INVENTORY_STAFF','WAREHOUSE_PERSONNEL','SELLER','SYSTEM','API') NOT NULL,
  `created_at` DATETIME(3) NOT NULL,
  `notes` TEXT NULL,
  -- Cross-module links
  `core_movement_id` BIGINT UNSIGNED NULL,
  `core_product_id` BIGINT UNSIGNED NULL,
  `core_warehouse_id` BIGINT UNSIGNED NULL,
  `core_user_id` BIGINT UNSIGNED NULL,
  `core_from_bin_id` BIGINT UNSIGNED NULL,
  `core_to_bin_id` BIGINT UNSIGNED NULL,
  `core_notification_id` BIGINT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reference` (`reference`),
  KEY `idx_product` (`product_id`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_created` (`created_at`),
  KEY `idx_core_movement` (`core_movement_id`),
  KEY `idx_core_product` (`core_product_id`),
  KEY `idx_core_warehouse` (`core_warehouse_id`),
  KEY `idx_core_user` (`core_user_id`),
  KEY `idx_core_from_bin` (`core_from_bin_id`),
  KEY `idx_core_to_bin` (`core_to_bin_id`),
  KEY `idx_core_notification` (`core_notification_id`),
  CONSTRAINT `fk_m3_mov_core` FOREIGN KEY (`core_movement_id`) REFERENCES `inventory_movements`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_mov_core_product` FOREIGN KEY (`core_product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_mov_core_warehouse` FOREIGN KEY (`core_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_mov_core_user` FOREIGN KEY (`core_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_mov_core_from_bin` FOREIGN KEY (`core_from_bin_id`) REFERENCES `storage_bins`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_mov_core_to_bin` FOREIGN KEY (`core_to_bin_id`) REFERENCES `storage_bins`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_mov_core_notification` FOREIGN KEY (`core_notification_id`) REFERENCES `notifications`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Stock movement ledger';

-- 2.2 m3_reservations: Stock reservations/holds
CREATE TABLE IF NOT EXISTS `m3_reservations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL,
  `reference_type` ENUM('CART','ORDER','QUOTE','TRANSFER','MANUAL') NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  `requested` INT NOT NULL,
  `reserved` INT NOT NULL,
  `status` ENUM('PENDING','ACTIVE','PARTIAL','COMMITTED','RELEASED','EXPIRED','CANCELLED') NOT NULL,
  `created_at` DATETIME(3) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Cross-module links
  `core_order_id` BIGINT UNSIGNED NULL,
  `core_order_item_id` BIGINT UNSIGNED NULL,
  `core_product_id` BIGINT UNSIGNED NULL,
  `core_warehouse_id` BIGINT UNSIGNED NULL,
  `core_notification_id` BIGINT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reference` (`reference`),
  KEY `idx_product` (`product_id`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_status` (`status`),
  KEY `idx_expires` (`expires_at`),
  KEY `idx_core_order` (`core_order_id`),
  KEY `idx_core_order_item` (`core_order_item_id`),
  KEY `idx_core_product` (`core_product_id`),
  KEY `idx_core_warehouse` (`core_warehouse_id`),
  KEY `idx_core_notification` (`core_notification_id`),
  CONSTRAINT `fk_m3_res_core_product` FOREIGN KEY (`core_product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_res_core_warehouse` FOREIGN KEY (`core_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_res_core_order` FOREIGN KEY (`core_order_id`) REFERENCES `orders`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_res_core_order_item` FOREIGN KEY (`core_order_item_id`) REFERENCES `order_items`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_res_core_notification` FOREIGN KEY (`core_notification_id`) REFERENCES `notifications`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Stock reservations';

-- 2.3 m3_alerts: M3-specific low stock alerts
CREATE TABLE IF NOT EXISTS `m3_alerts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `warehouse_id` BIGINT UNSIGNED NOT NULL,
  `reorder_point` INT NOT NULL,
  `available` INT NOT NULL,
  `status` ENUM('ACTIVE','ACKNOWLEDGED','RESOLVED','SUPPRESSED') NOT NULL,
  `priority` ENUM('LOW','MEDIUM','HIGH','CRITICAL') NOT NULL,
  `created_at` DATETIME(3) NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Cross-module links
  `core_alert_id` BIGINT UNSIGNED NULL,
  `core_product_id` BIGINT UNSIGNED NULL,
  `core_warehouse_id` BIGINT UNSIGNED NULL,
  `core_notification_id` BIGINT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reference` (`reference`),
  KEY `idx_product` (`product_id`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_status` (`status`),
  KEY `idx_priority` (`priority`),
  KEY `idx_core_alert` (`core_alert_id`),
  KEY `idx_core_product` (`core_product_id`),
  KEY `idx_core_warehouse` (`core_warehouse_id`),
  KEY `idx_core_notification` (`core_notification_id`),
  CONSTRAINT `fk_m3_alert_core` FOREIGN KEY (`core_alert_id`) REFERENCES `low_stock_alerts`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_alert_core_product` FOREIGN KEY (`core_product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_alert_core_warehouse` FOREIGN KEY (`core_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_alert_core_notification` FOREIGN KEY (`core_notification_id`) REFERENCES `notifications`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Low stock alerts';

-- ============================================================
-- STEP 3: SAFE SEEDS (INSERT IGNORE - won't disrupt existing)
-- ============================================================

-- 3.1 Add M3 default bins to existing warehouse (INSERT IGNORE)
INSERT IGNORE INTO `storage_bins`
  (`warehouse_id`, `zone`, `aisle`, `rack`, `bin`, `code`, `bin_type`, `max_weight_kg`, `max_volume_m3`, `max_units`, `m3_type`, `m3_occupancy`, `m3_volume_m3`, `m3_max_weight_kg`, `m3_max_units`, `m3_is_pickable`, `is_active`, `is_pickable`, `sort_order`)
VALUES
-- Warehouse 1 additional zones (core has A-D, 36 bins. Adding E-H for M3)
(1, 'E', '01', '01', '01', 'E-01-01-01', 'STANDARD', 800, 120, 200, 'STANDARD', 0, 120, 800, 200, 1, 1, 1, 0),
(1, 'E', '01', '01', '02', 'E-01-01-02', 'STANDARD', 800, 120, 200, 'STANDARD', 0, 120, 800, 200, 1, 1, 1, 1),
(1, 'E', '01', '01', '03', 'E-01-01-03', 'STANDARD', 800, 120, 200, 'STANDARD', 0, 120, 800, 200, 1, 1, 1, 2),
(1, 'F', '01', '01', '01', 'F-01-01-01', 'BULK', 2000, 240, 400, 'BULK', 0, 240, 2000, 400, 1, 1, 1, 0),
(1, 'F', '01', '01', '02', 'F-01-01-02', 'BULK', 2000, 240, 400, 'BULK', 0, 240, 2000, 400, 1, 1, 1, 1),
(1, 'G', '01', '01', '01', 'G-01-01-01', 'COLD_STORAGE', 2000, 240, 400, 'COLD_STORAGE', 0, 240, 2000, 400, 1, 1, 1, 0),
(1, 'H', '01', '01', '01', 'H-01-01-01', 'QUARANTINE', 800, 120, 200, 'QUARANTINE', 0, 120, 800, 200, 1, 1, 1, 0);

-- 3.2 Add M3 fields to existing products (safe defaults)
UPDATE IGNORE `products` SET
  `m3_sku` = CONCAT('M3-', `sku`),
  `m3_reorder_point` = 10,
  `m3_reorder_qty` = 50,
  `m3_avg_cost` = COALESCE(`base_price`, 0),
  `m3_abc` = 'B',
  `m3_uom` = 'PCS'
WHERE `m3_sku` IS NULL;

-- 3.3 Sync inventory M3 fields (safe)
UPDATE IGNORE `inventory` SET
  `m3_physical` = `quantity`,
  `m3_reserved` = `reserved`,
  `m3_damaged` = 0,
  `m3_bin_code` = CONCAT('A-01-01-01')
WHERE `m3_physical` IS NULL OR `m3_physical` = 0;

-- ============================================================
-- VERIFICATION
-- ============================================================

SET FOREIGN_KEY_CHECKS = 1;

-- Verify M3 columns added
SELECT 'warehouses' AS table_name, COUNT(*) AS m3_cols
FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='ecommerce' AND TABLE_NAME='warehouses' AND COLUMN_NAME LIKE 'm3_%'
UNION ALL SELECT 'products', COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='ecommerce' AND TABLE_NAME='products' AND COLUMN_NAME LIKE 'm3_%'
UNION ALL SELECT 'storage_bins', COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='ecommerce' AND TABLE_NAME='storage_bins' AND COLUMN_NAME LIKE 'm3_%'
UNION ALL SELECT 'inventory', COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='ecommerce' AND TABLE_NAME='inventory' AND COLUMN_NAME LIKE 'm3_%'
UNION ALL SELECT 'low_stock_alerts', COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='ecommerce' AND TABLE_NAME='low_stock_alerts' AND COLUMN_NAME LIKE 'm3_%';

-- Verify new tables
SHOW TABLES LIKE 'm3_%';

-- Verify FKs
SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'ecommerce' AND TABLE_NAME LIKE 'm3_%' AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, COLUMN_NAME;

SELECT 'M3 Core Extensions installed successfully!' AS status;