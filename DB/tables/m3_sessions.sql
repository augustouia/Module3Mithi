-- M3 Sessions
-- Run in: ecommerce database (after 03_m3_staff.sql)
-- Links to core: users (core_user_id)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `m3_sessions`;
CREATE TABLE `m3_sessions` (
  `token` VARCHAR(255) NOT NULL,
  `staff_id` VARCHAR(64) NOT NULL,
  `expires_at` BIGINT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  -- Cross-module link to core users table (for direct user lookup)
  `core_user_id` BIGINT UNSIGNED NULL,
  PRIMARY KEY (`token`),
  KEY `idx_staff` (`staff_id`),
  KEY `idx_expires` (`expires_at`),
  KEY `idx_core_user` (`core_user_id`),
  CONSTRAINT `fk_m3_sessions_staff` FOREIGN KEY (`staff_id`) REFERENCES `m3_staff`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_m3_sessions_core_user` FOREIGN KEY (`core_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Module 3: Authentication sessions';

SET FOREIGN_KEY_CHECKS = 1;