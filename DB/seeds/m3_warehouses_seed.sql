-- M3 Warehouses Seed Data
-- Run in: ecommerce database (after 01_m3_warehouses.sql)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO `m3_warehouses` (`id`, `code`, `name`, `city`, `province`, `capacity_pallets`, `capacity_m3`, `contact_name`, `is_active`) VALUES
(1, 'WH-ZMB-01', 'Zambales Main Hub', 'Olongapo City', 'Zambales', 1200, 4800, 'Maricel Dizon', TRUE),
(2, 'WH-PAM-02', 'Pampanga Fulfillment', 'San Fernando', 'Pampanga', 860, 3400, 'Jomar Santos', TRUE),
(3, 'WH-QC-03', 'Quezon City Cross-Dock', 'Quezon City', 'Metro Manila', 540, 2100, 'Aileen Cruz', TRUE);

SET FOREIGN_KEY_CHECKS = 1;