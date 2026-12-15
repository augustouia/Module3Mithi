-- M3 Reservations (Stock Holds)
-- Run in: ecommerce database (after 05_m3_inventory.sql, 01_m3_warehouses.sql)
-- Links to core: orders (core_order_id), order_items (core_order_item_id), products (core_product_id), warehouses (core_warehouse_id), notifications (core_notification_id)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `m3_reservations`;
CREATE TABLE `m3_reservations` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL,
  `reference_type` ENUM('CART','ORDER','QUOTE','TRANSFER','MANUAL') NOT NULL,
  `product_id` INT NOT NULL,
  `warehouse_id` INT NOT NULL,
  `requested` INT NOT NULL,
  `reserved` INT NOT NULL,
  `status` ENUM('PENDING','ACTIVE','PARTIAL','COMMITTED','RELEASED','EXPIRED','CANCELLED') NOT NULL,
  `created_at` DATETIME(3) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Cross-module links to core tables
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

SET FOREIGN_KEY_CHECKS = 1;