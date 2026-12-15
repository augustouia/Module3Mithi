-- M3 Alerts (Low Stock)
-- Run in: ecommerce database (after 05_m3_inventory.sql, 01_m3_warehouses.sql)
-- Links to core: low_stock_alerts (core_alert_id), products (core_product_id), warehouses (core_warehouse_id), notifications (core_notification_id)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `m3_alerts`;
CREATE TABLE `m3_alerts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL,
  `product_id` INT NOT NULL,
  `warehouse_id` INT NOT NULL,
  `reorder_point` INT NOT NULL,
  `available` INT NOT NULL,
  `status` ENUM('ACTIVE','ACKNOWLEDGED','RESOLVED','SUPPRESSED') NOT NULL,
  `priority` ENUM('LOW','MEDIUM','HIGH','CRITICAL') NOT NULL,
  `created_at` DATETIME(3) NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Cross-module links to core tables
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

SET FOREIGN_KEY_CHECKS = 1;