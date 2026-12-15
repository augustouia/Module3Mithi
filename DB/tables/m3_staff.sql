-- M3 Staff
-- Run in: ecommerce database (after 01_m3_warehouses.sql)
-- Links to core: users (core_user_id), warehouses (core_warehouse_id), notifications (core_notification_id)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `m3_staff`;
CREATE TABLE `m3_staff` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `role` ENUM('WAREHOUSE_PERSONNEL','INVENTORY_STAFF') NOT NULL,
  `shift` VARCHAR(100) NOT NULL,
  `warehouse_id` INT DEFAULT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Cross-module links
  `core_user_id` BIGINT UNSIGNED NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_email` (`email`),
  KEY `idx_warehouse` (`warehouse_id`),
  KEY `idx_core_user` (`core_user_id`),
  CONSTRAINT `fk_m3_staff_core_user` FOREIGN KEY (`core_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Staff accounts';

SET FOREIGN_KEY_CHECKS = 1;