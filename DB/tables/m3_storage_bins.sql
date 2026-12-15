-- M3 Storage Bins
-- Run in: ecommerce database (after 01_m3_warehouses.sql)
-- Links to core: storage_bins (core_bin_id), warehouses (core_warehouse_id)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `m3_storage_bins`;
CREATE TABLE `m3_storage_bins` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `warehouse_id` INT NOT NULL,
  `zone` VARCHAR(16) NOT NULL,
  `aisle` VARCHAR(16) NOT NULL,
  `rack` VARCHAR(16) NOT NULL,
  `bin` VARCHAR(16) NOT NULL,
  `code` VARCHAR(64) NOT NULL,
  `label` VARCHAR(64) NOT NULL,
  `type` ENUM('STANDARD','BULK','COLD_STORAGE','HAZMAT','QUARANTINE','PICKING','PACKING') NOT NULL,
  `occupancy` INT NOT NULL DEFAULT 0,
  `volume_m3` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `item_count` INT NOT NULL DEFAULT 0,
  `max_weight_kg` INT NOT NULL DEFAULT 800,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Cross-module links
  `core_bin_id` BIGINT UNSIGNED NULL,
  `core_warehouse_id` BIGINT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_code` (`code`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_core_bin` (`core_bin_id`),
  KEY `idx_core_warehouse` (`core_warehouse_id`),
  CONSTRAINT `fk_m3_bin_core` FOREIGN KEY (`core_bin_id`) REFERENCES `storage_bins`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_m3_bin_core_wh` FOREIGN KEY (`core_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Storage bin locations';

SET FOREIGN_KEY_CHECKS = 1;