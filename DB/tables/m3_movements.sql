-- M3 Movements (Stock Ledger)
-- Run in: ecommerce database (after 05_m3_inventory.sql, 01_m3_warehouses.sql)
-- Links to core: inventory_movements (core_movement_id), users (core_user_id), products (core_product_id), warehouses (core_warehouse_id), notifications (core_notification_id)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `m3_movements`;
CREATE TABLE `m3_movements` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(64) NOT NULL,
  `type` VARCHAR(64) NOT NULL,
  `reference_type` VARCHAR(64) NOT NULL,
  `reference_number` VARCHAR(64) DEFAULT NULL,
  `product_id` INT NOT NULL,
  `warehouse_id` INT NOT NULL,
  `from_bin` VARCHAR(64) DEFAULT NULL,
  `to_bin` VARCHAR(64) DEFAULT NULL,
  `qty_before` INT NOT NULL,
  `qty_delta` INT NOT NULL,
  `qty_after` INT NOT NULL,
  `performed_by` VARCHAR(255) NOT NULL,
  `role` ENUM('INVENTORY_STAFF','WAREHOUSE_PERSONNEL','SELLER','SYSTEM','API') NOT NULL,
  `created_at` DATETIME(3) NOT NULL,
  `notes` TEXT DEFAULT NULL,
  -- Cross-module links to core tables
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

SET FOREIGN_KEY_CHECKS = 1;