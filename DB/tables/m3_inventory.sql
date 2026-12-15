-- M3 Inventory (Products)
-- Run in: ecommerce database (after 01_m3_warehouses.sql, 02_m3_storage_bins.sql)
-- Links to core: products (core_product_id), warehouses (core_warehouse_id), storage_bins (core_bin_id)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `m3_inventory`;
CREATE TABLE `m3_inventory` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `sku` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `brand` VARCHAR(100) NOT NULL,
  `store` VARCHAR(100) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `uom` ENUM('PCS','BOX','PALLET','KG','L','M') NOT NULL,
  `image` VARCHAR(500) NOT NULL,
  `reorder_point` INT NOT NULL,
  `reorder_qty` INT NOT NULL,
  `avg_cost` DECIMAL(12,2) NOT NULL,
  `abc` ENUM('A','B','C') NOT NULL,
  `warehouse_id` INT NOT NULL,
  `bin_code` VARCHAR(64) NOT NULL,
  `lot_number` VARCHAR(64) DEFAULT NULL,
  `expiry_date` DATE DEFAULT NULL,
  `physical` INT NOT NULL DEFAULT 0,
  `reserved` INT NOT NULL DEFAULT 0,
  `damaged` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Cross-module links to core tables
  `core_product_id` BIGINT UNSIGNED NULL,
  `core_warehouse_id` BIGINT UNSIGNED NULL,
  `core_bin_id` BIGINT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sku` (`sku`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_bin` (`bin_code`),
  KEY `idx_category` (`category`),
  KEY `idx_abc` (`abc`),
  KEY `idx_core_product` (`core_product_id`),
  KEY `idx_core_warehouse` (`core_warehouse_id`),
  KEY `idx_core_bin` (`core_bin_id`),
  CONSTRAINT `fk_m3_inv_core_product` FOREIGN KEY (`core_product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_inv_core_warehouse` FOREIGN KEY (`core_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_inv_core_bin` FOREIGN KEY (`core_bin_id`) REFERENCES `storage_bins`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Product inventory';

SET FOREIGN_KEY_CHECKS = 1;