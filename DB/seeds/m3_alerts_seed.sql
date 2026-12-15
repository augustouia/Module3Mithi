-- M3 Alerts Seed Data (6 alerts)
-- Run in: ecommerce database (after 08_m3_alerts.sql, m3_inventory_seed.sql, m3_warehouses_seed.sql)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO `m3_alerts` (`id`, `reference`, `product_id`, `warehouse_id`, `reorder_point`, `available`, `status`, `priority`, `created_at`) VALUES
(4, 'ALR-20261204-0004', 8, 3, 80, 122, 'RESOLVED', 'MEDIUM', '2026-12-04 08:00:00.000'),
(5, 'ALR-20261206-0005', 6, 2, 25, 22, 'ACTIVE', 'MEDIUM', '2026-12-06 15:30:00.000'),
(6, 'ALR-20261207-0006', 9, 2, 10, 0, 'ACKNOWLEDGED', 'CRITICAL', '2026-12-07 10:02:00.000'),
(7, 'ALR-20261209-0007', 7, 3, 50, 42, 'ACTIVE', 'HIGH', '2026-12-09 08:50:00.000'),
(8, 'ALR-20261209-0008', 2, 1, 15, 9, 'ACTIVE', 'HIGH', '2026-12-09 10:58:00.000'),
(9, 'ALR-20261209-0009', 3, 1, 5, 0, 'ACTIVE', 'CRITICAL', '2026-12-08 16:32:00.000');

SET FOREIGN_KEY_CHECKS = 1;